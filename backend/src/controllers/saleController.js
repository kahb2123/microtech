const { query, transaction } = require("../config/db");
const { success, error } = require("../utils/apiResponse");
const {
  aggregateItems,
  lockInventory,
  adjustOnHand,
  inventoryError,
} = require("../services/inventoryService");

const isValidDate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const nextSaleNumber = async (conn, saleDate) => {
  await conn.query(
    `INSERT INTO sale_number_sequences (sale_date, last_number)
     SELECT ?, COUNT(*) FROM sales WHERE sale_date = ?
     ON DUPLICATE KEY UPDATE last_number = GREATEST(last_number, VALUES(last_number))`,
    [saleDate, saleDate]
  );
  const [[sequence]] = await conn.query(
    "SELECT last_number FROM sale_number_sequences WHERE sale_date = ? FOR UPDATE",
    [saleDate]
  );
  const nextNumber = Number(sequence.last_number) + 1;
  await conn.query(
    "UPDATE sale_number_sequences SET last_number = ? WHERE sale_date = ?",
    [nextNumber, saleDate]
  );
  return `SAL-${saleDate.replace(/-/g, "")}-${String(nextNumber).padStart(4, "0")}`;
};

const saleCreate = async (req, res, next) => {
  try {
    const {
      customer_id, sale_date, payment_method, amount_paid = 0, items,
      discount = 0, delivery_fee = 0, tax_amount = 0,
    } = req.body;
    if (!Array.isArray(items) || !items.length || !isValidDate(sale_date)) {
      return error(res, "Sale date and at least one product are required", 400);
    }

    const saleItems = aggregateItems(items);
    const amountPaid = Number(amount_paid);
    const discountAmount = Number(discount);
    const deliveryFee = Number(delivery_fee);
    const taxAmount = Number(tax_amount);
    if (![amountPaid, discountAmount, deliveryFee, taxAmount].every(Number.isFinite) ||
        amountPaid < 0 || discountAmount < 0 || deliveryFee < 0 || taxAmount < 0) {
      return error(res, "Sale amounts must be non-negative numbers", 400);
    }

    let createdSale;
    await transaction(async (conn) => {
      const productLines = [];
      let subtotal = 0;
      for (const item of saleItems) {
        const stock = await lockInventory(conn, item.product_id);
        if (!stock.is_active) throw inventoryError(`Product ${stock.name} is archived`, 409);
        const available = Number(stock.quantity_on_hand) - Number(stock.quantity_reserved);
        if (available < item.quantity) throw inventoryError(`Insufficient available stock for ${stock.name}`, 409);
        const unitPrice = Number(stock.selling_price);
        productLines.push({ ...item, name: stock.name, unitPrice });
        subtotal += unitPrice * item.quantity;
      }

      const totalAmount = subtotal + taxAmount + deliveryFee - discountAmount;
      if (totalAmount < 0 || amountPaid > totalAmount) {
        throw inventoryError("Sale totals and payment amount are invalid");
      }
      const remainingBalance = totalAmount - amountPaid;
      const paymentStatus = remainingBalance === 0
        ? "Paid"
        : amountPaid > 0 ? "Partially Paid" : "Unpaid";
      const saleNumber = await nextSaleNumber(conn, sale_date);
      const [saleResult] = await conn.query(
        `INSERT INTO sales
          (sale_number, customer_id, sale_date, subtotal, discount, tax_amount, delivery_fee,
           total_amount, cogs, payment_method, payment_status, amount_paid, remaining_balance, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          saleNumber, customer_id || null, sale_date, subtotal, discountAmount, taxAmount,
          deliveryFee, totalAmount, 0, payment_method || "Cash", paymentStatus,
          amountPaid, remainingBalance, req.user.id,
        ]
      );
      const saleId = saleResult.insertId;
      createdSale = { id: saleId, sale_number: saleNumber };
      let totalCogs = 0;

      for (const item of productLines) {
        const [saleItemResult] = await conn.query(
          `INSERT INTO sale_items
            (sale_id, product_id, quantity, unit_price, total_price, cost_price, total_cost)
           VALUES (?, ?, ?, ?, ?, 0, 0)`,
          [
            saleId, item.product_id, item.quantity, item.unitPrice,
            item.unitPrice * item.quantity,
          ]
        );
        const stockAdjustment = await adjustOnHand(conn, {
          productId: item.product_id,
          delta: -item.quantity,
          movementType: "Sale",
          reason: "Sale completed",
          referenceType: "sale",
          referenceId: saleId,
          referenceNumber: saleNumber,
          userId: req.user.id,
          saleId,
          saleItemId: saleItemResult.insertId,
        });
        const itemCogs = Number(stockAdjustment.costOfGoods);
        totalCogs += itemCogs;
        await conn.query(
          "UPDATE sale_items SET cost_price = ?, total_cost = ? WHERE id = ?",
          [Number((itemCogs / item.quantity).toFixed(2)), itemCogs, saleItemResult.insertId]
        );
      }

      await conn.query("UPDATE sales SET cogs = ? WHERE id = ?", [Number(totalCogs.toFixed(2)), saleId]);
      let customerName = "Walk-in Customer";
      if (customer_id) {
        const [custRows] = await conn.query(`SELECT CONCAT(first_name, ' ', last_name) as name FROM customers WHERE id = ?`, [customer_id]);
        if (custRows && custRows[0] && custRows[0].name) {
          customerName = custRows[0].name;
        }
      }
      try {
        await conn.query(
          `INSERT INTO income_transactions
            (transaction_id, income_source, reference_type, reference_id, customer_name, description, amount, payment_method, payment_status, transaction_date, transaction_type, income_category, created_by)
           VALUES (?, 'Product Sales', 'sale', ?, ?, 'Product sale', ?, ?, ?, ?, 'System Generated', 'Product Sales', ?)`,
          [`INC-SAL${saleId}`, saleId, customerName, totalAmount, payment_method || 'Cash', paymentStatus, sale_date, req.user.id]
        );
      } catch (incomeErr) {
        console.error("Auto income recording failed (non-fatal):", incomeErr.message);
      }
      try {
        await conn.query(
          `INSERT INTO income_records
            (reference_type, reference_id, category, description, amount, income_date, payment_method, customer_id, recorded_by)
           VALUES ('sale', ?, 'Product Sales', 'Product sale', ?, ?, ?, ?, ?)`,
          [saleId, totalAmount, sale_date, payment_method || null, customer_id || null, req.user.id]
        );
      } catch (recordsErr) {
        console.error("Income records insert failed (non-fatal):", recordsErr.message);
      }
      try {
        await conn.query(
          `INSERT INTO financial_transactions
            (account_id, transaction_type, amount, reference_type, reference_id, description, transaction_date, recorded_by)
           VALUES ((SELECT id FROM accounts WHERE type = 'Cash' LIMIT 1), 'Receipt', ?, 'sale', ?, 'Sale receipt', ?, ?)`,
          [amountPaid, saleId, sale_date, req.user.id]
        );
      } catch (ftErr) {
        console.error("Financial transactions insert failed (non-fatal):", ftErr.message);
      }
    });
    return success(res, createdSale, "Sale completed and inventory updated", 201);
  } catch (err) { next(err); }
};

const saleList = async (req, res, next) => {
  try {
    const { from, to, search } = req.query;
    if ((from && !isValidDate(from)) || (to && !isValidDate(to)) || (from && to && from > to)) {
      return error(res, "A valid start and end date are required", 400);
    }

    const conditions = [];
    const params = [];
    if (from) {
      conditions.push("s.sale_date >= ?");
      params.push(from);
    }
    if (to) {
      conditions.push("s.sale_date <= ?");
      params.push(to);
    }
    if (search) {
      const term = `%${search}%`;
      conditions.push(`(
        s.sale_number LIKE ?
        OR CONCAT('SAL-', DATE_FORMAT(s.sale_date, '%Y%m%d'), '-', LPAD(s.daily_sale_sequence, 4, '0')) LIKE ?
        OR CONCAT_WS(' ', c.first_name, c.last_name) LIKE ?
        OR c.phone LIKE ?
        OR EXISTS (
          SELECT 1
          FROM sale_items search_items
          JOIN products search_products ON search_products.id = search_items.product_id
          WHERE search_items.sale_id = s.id
            AND COALESCE(NULLIF(search_products.name, ''), CONCAT_WS(' ', search_products.brand, search_products.model)) LIKE ?
        )
      )`);
      params.push(term, term, term, term, term);
    }
    const whereSql = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const [rows] = await query(
      `SELECT s.*,
              CONCAT('SAL-', DATE_FORMAT(s.sale_date, '%Y%m%d'), '-', LPAD(s.daily_sale_sequence, 4, '0')) AS display_sale_number,
              c.first_name, c.last_name, c.phone,
              (SELECT GROUP_CONCAT(
                 DISTINCT COALESCE(NULLIF(p.name, ''), CONCAT_WS(' ', p.brand, p.model))
                   ORDER BY COALESCE(NULLIF(p.name, ''), CONCAT_WS(' ', p.brand, p.model)) SEPARATOR ', '
               )
               FROM sale_items si
               JOIN products p ON p.id = si.product_id
               WHERE si.sale_id = s.id) AS product_names
       FROM (
         SELECT sale_rows.*,
                ROW_NUMBER() OVER (PARTITION BY sale_date ORDER BY id) AS daily_sale_sequence
         FROM sales sale_rows
       ) s
       LEFT JOIN customers c ON c.id = s.customer_id
       ${whereSql}
       ORDER BY s.created_at DESC`,
      params
    );
    return success(res, rows);
  } catch (err) { next(err); }
};

const saleGet = async (req, res, next) => {
  try {
    const [sales] = await query(
      `SELECT numbered_sales.*,
              CONCAT('SAL-', DATE_FORMAT(numbered_sales.sale_date, '%Y%m%d'), '-', LPAD(numbered_sales.daily_sale_sequence, 4, '0')) AS display_sale_number
       FROM (
         SELECT sale_rows.*,
                ROW_NUMBER() OVER (PARTITION BY sale_date ORDER BY id) AS daily_sale_sequence
         FROM sales sale_rows
       ) numbered_sales
       WHERE numbered_sales.id = ? OR numbered_sales.sale_number = ?
          OR CONCAT('SAL-', DATE_FORMAT(numbered_sales.sale_date, '%Y%m%d'), '-', LPAD(numbered_sales.daily_sale_sequence, 4, '0')) = ?`,
      [req.params.id, req.params.id, req.params.id]
    );
    if (!sales.length) return error(res, "Sale not found", 404);
    const sale = sales[0];
    const [items] = await query(
      `SELECT si.*, COALESCE(NULLIF(p.name, ''), CONCAT_WS(' ', p.brand, p.model)) as name, p.sku
       FROM sale_items si
       LEFT JOIN products p ON p.id = si.product_id
       WHERE si.sale_id = ?`,
      [sale.id]
    );
    return success(res, { ...sale, items });
  } catch (err) { next(err); }
};

module.exports = { saleCreate, saleList, saleGet };
