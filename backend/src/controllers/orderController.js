const { query, transaction } = require("../config/db");
const { success, error } = require("../utils/apiResponse");
const {
  aggregateItems,
  assertOrderStockAvailable,
  lockInventory,
  adjustOnHand,
  reserveOrderStock,
  releaseOrderStock,
  fulfillOrderStock,
  inventoryError,
} = require("../services/inventoryService");

const activeOrderStatuses = new Set(["Confirmed", "Processing", "Ready for Pickup", "Out for Delivery"]);
const allowedStatuses = new Set([...activeOrderStatuses, "Pending", "Completed", "Cancelled"]);
const transitions = {
  Pending: new Set(["Confirmed", "Cancelled"]),
  Confirmed: new Set(["Processing", "Ready for Pickup", "Out for Delivery", "Completed", "Cancelled"]),
  Processing: new Set(["Ready for Pickup", "Out for Delivery", "Completed", "Cancelled"]),
  "Ready for Pickup": new Set(["Completed", "Cancelled"]),
  "Out for Delivery": new Set(["Completed", "Cancelled"]),
  Completed: new Set(),
  Cancelled: new Set(),
};

const orderItems = async (conn, orderId) => {
  const [items] = await conn.query(
    "SELECT product_id, SUM(quantity) as quantity FROM order_items WHERE order_id = ? GROUP BY product_id ORDER BY product_id",
    [orderId]
  );
  return items;
};

const hasLegacyOrderDeduction = async (conn, order) => {
  const [rows] = await conn.query(
    `SELECT id FROM inventory_movements
     WHERE reference_type = 'order' AND reference_number = ? AND movement_type = 'Sale'
     LIMIT 1`,
    [order.order_number]
  );
  return rows.length > 0;
};

const reserveOrder = async (conn, { order, items, userId }) => {
  const [reservations] = await conn.query(
    "SELECT id FROM stock_reservations WHERE order_id = ? AND status = 'Active' LIMIT 1",
    [order.id]
  );
  if (reservations.length) return;

  if (await hasLegacyOrderDeduction(conn, order)) {
    throw inventoryError(
      "Legacy order stock cannot be restored automatically because its original FIFO batch is unknown; record an authorized inventory adjustment.",
      409
    );
  }
  await reserveOrderStock(conn, {
    orderId: order.id,
    orderNumber: order.order_number,
    items,
    userId,
  });
};

const orderCreate = async (req, res, next) => {
  try {
    const {
      customer_name, customer_phone, customer_email, delivery_address, city, order_notes,
      payment_method, items, delivery_fee = 0, discount = 0,
    } = req.body;
    const customerName = String(customer_name || "").trim();
    const customerPhone = String(customer_phone || "").trim();
    const customerEmail = String(customer_email || "").trim() || null;
    const deliveryAddress = String(delivery_address || "").trim() || null;
    const customerCity = String(city || "").trim() || null;
    if (!customerName || !customerPhone || !Array.isArray(items) || !items.length) {
      return error(res, "Customer name, phone, and at least one product are required", 400);
    }
    const numericDeliveryFee = Number(delivery_fee);
    const numericDiscount = Number(discount);
    if (![numericDeliveryFee, numericDiscount].every(Number.isFinite) ||
        numericDeliveryFee < 0 || numericDiscount < 0) {
      return error(res, "Delivery fee and discount must be non-negative numbers", 400);
    }

    let orderNumber;
    let orderId;
    await transaction(async (conn) => {
      const itemsToOrder = await assertOrderStockAvailable(conn, items);
      let subtotal = 0;
      const orderLines = [];
      for (const item of itemsToOrder) {
        const stock = await lockInventory(conn, item.product_id);
        const unitPrice = Number(stock.selling_price);
        subtotal += unitPrice * item.quantity;
        orderLines.push({ ...item, unitPrice });
      }
      const totalAmount = subtotal + numericDeliveryFee - numericDiscount;
      if (totalAmount < 0) throw inventoryError("Order total cannot be negative");

      const nameParts = customerName.split(/\s+/);
      const firstName = nameParts.shift();
      const lastName = nameParts.join(" ");
      const [existingCustomers] = await conn.query(
        `SELECT id FROM customers
         WHERE phone = ?
           AND LOWER(TRIM(CONCAT_WS(' ', first_name, last_name))) = LOWER(?)
         ORDER BY id
         LIMIT 1
         FOR UPDATE`,
        [customerPhone, customerName]
      );
      let customerId;
      if (existingCustomers.length) {
        customerId = existingCustomers[0].id;
        await conn.query(
          `UPDATE customers
           SET first_name = ?, last_name = ?, email = COALESCE(?, email),
               address = ?, city = ?
           WHERE id = ?`,
          [firstName, lastName, customerEmail, deliveryAddress, customerCity, customerId]
        );
      } else {
        const [customerResult] = await conn.query(
          `INSERT INTO customers (first_name, last_name, phone, email, address, city)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [firstName, lastName, customerPhone, customerEmail, deliveryAddress, customerCity]
        );
        customerId = customerResult.insertId;
      }

      orderNumber = `MT${Date.now()}`;
      const [result] = await conn.query(
        `INSERT INTO orders
          (customer_id, order_number, customer_name, customer_phone, customer_email, delivery_address, city,
           order_notes, subtotal, delivery_fee, discount, total_amount, payment_method, payment_status, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Unpaid', 'Pending')`,
        [
          customerId, orderNumber, customerName, customerPhone, customerEmail,
          deliveryAddress, customerCity, order_notes || null, subtotal,
          numericDeliveryFee, numericDiscount, totalAmount, payment_method || null,
        ]
      );
      orderId = result.insertId;

      for (const item of orderLines) {
        await conn.query(
          "INSERT INTO order_items (order_id, product_id, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?)",
          [orderId, item.product_id, item.quantity, item.unitPrice, item.unitPrice * item.quantity]
        );
      }
      await conn.query(
        "INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_values, ip_address) VALUES (?, ?, ?, ?, ?, ?)",
        [req.user?.id || null, "create", "orders", orderId, JSON.stringify(req.body), req.ip]
      );
    });

    return success(res, { id: orderId, order_number: orderNumber }, "Order placed; stock will be reserved when confirmed", 201);
  } catch (err) { next(err); }
};

const orderList = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, status, payment_status } = req.query;
    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const take = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (currentPage - 1) * take;
    const where = [];
    const params = [];
    if (search) {
      where.push("(order_number LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ?)");
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (status) { where.push("status = ?"); params.push(status); }
    if (payment_status) { where.push("payment_status = ?"); params.push(payment_status); }
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const [rows] = await query(
      `SELECT * FROM orders ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, take, offset]
    );
    const [[{ count }]] = await query(`SELECT COUNT(*) as count FROM orders ${whereSql}`, params);
    return success(res, { data: rows, total: Number(count), page: currentPage, limit: take });
  } catch (err) { next(err); }
};

const orderGet = async (req, res, next) => {
  try {
    const [orders] = await query(
      "SELECT * FROM orders WHERE order_number = ? OR id = ?",
      [req.params.id, req.params.id]
    );
    if (!orders.length) return error(res, "Order not found", 404);
    const order = orders[0];
    const [items] = await query(
      `SELECT oi.*, COALESCE(NULLIF(p.name, ''), CONCAT_WS(' ', p.brand, p.model)) as name, p.sku
       FROM order_items oi
       LEFT JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = ?`,
      [order.id]
    );
    return success(res, { ...order, items });
  } catch (err) { next(err); }
};

const orderUpdateStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!allowedStatuses.has(status)) return error(res, "Invalid order status", 400);

    await transaction(async (conn) => {
      const [orders] = await conn.query("SELECT * FROM orders WHERE id = ? FOR UPDATE", [req.params.id]);
      if (!orders.length) throw inventoryError("Order not found", 404);
      const order = orders[0];
      if (status === order.status) {
        if (activeOrderStatuses.has(status)) {
          await reserveOrder(conn, { order, items: await orderItems(conn, order.id), userId: req.user.id });
        }
        return;
      }
      if (!transitions[order.status]?.has(status)) {
        throw inventoryError(`Order cannot move from ${order.status} to ${status}`, 409);
      }

      const items = await orderItems(conn, order.id);
      if (activeOrderStatuses.has(status)) {
        await reserveOrder(conn, { order, items, userId: req.user.id });
      } else if (status === "Cancelled") {
        const [reservations] = await conn.query(
          "SELECT id FROM stock_reservations WHERE order_id = ? AND status = 'Active' LIMIT 1",
          [order.id]
        );
        if (reservations.length) {
          await releaseOrderStock(conn, { orderId: order.id, orderNumber: order.order_number, userId: req.user.id });
        } else if (await hasLegacyOrderDeduction(conn, order)) {
          throw inventoryError(
            "Legacy order stock cannot be restored automatically because its original FIFO batch is unknown; record an authorized inventory adjustment.",
            409
          );
        }
      } else if (status === "Completed") {
        await reserveOrder(conn, { order, items, userId: req.user.id });
        await fulfillOrderStock(conn, {
          orderId: order.id,
          orderNumber: order.order_number,
          userId: req.user.id,
          items,
        });
      }

      await conn.query("UPDATE orders SET status = ? WHERE id = ?", [status, order.id]);
      if (status === "Completed") {
        await conn.query(
          `INSERT INTO income_records
            (reference_type, reference_id, category, description, amount, income_date,
             payment_method, customer_id, recorded_by)
           SELECT 'order', o.id, 'Product Sales', ?, o.total_amount, CURRENT_DATE(),
                  o.payment_method, o.customer_id, ?
           FROM orders o
           WHERE o.id = ? AND o.sales_id IS NULL
             AND NOT EXISTS (
               SELECT 1 FROM income_records i
               WHERE i.reference_type = 'order' AND i.reference_id = o.id
             )`,
          [`Completed online order ${order.order_number}`, req.user.id, order.id]
        );
      }
      await conn.query(
        "INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_values, ip_address) VALUES (?, ?, ?, ?, ?, ?)",
        [req.user.id, "update_status", "orders", order.id, JSON.stringify({ status }), req.ip]
      );
    });
    return success(res, null, "Order status and inventory updated");
  } catch (err) { next(err); }
};

const orderTrack = async (req, res, next) => {
  try {
    const phone = String(req.query.phone || "").trim();
    if (!phone) return error(res, "Phone number is required", 400);
    const [orders] = await query(
      "SELECT * FROM orders WHERE order_number = ? AND customer_phone = ?",
      [req.params.id, phone]
    );
    if (!orders.length) return error(res, "Order not found", 404);
    const order = orders[0];
    const [items] = await query(
      `SELECT oi.*, COALESCE(NULLIF(p.name, ''), CONCAT_WS(' ', p.brand, p.model)) as name, p.sku
       FROM order_items oi
       LEFT JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = ?`,
      [order.id]
    );
    return success(res, { ...order, items });
  } catch (err) { next(err); }
};

module.exports = { orderCreate, orderList, orderGet, orderUpdateStatus, orderTrack };
