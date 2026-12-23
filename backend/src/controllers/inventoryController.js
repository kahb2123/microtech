const { query, transaction } = require("../config/db");
const { success, error } = require("../utils/apiResponse");
const { adjustOnHand } = require("../services/inventoryService");

const inventoryList = async (req, res, next) => {
  try {
    const { search, status } = req.query;
    const where = [];
    const params = [];
    if (search) {
      where.push("(p.name LIKE ? OR p.sku LIKE ? OR p.brand LIKE ? OR p.model LIKE ?)");
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (status === "active") where.push("p.is_active = 1");
    if (status === "archived") where.push("p.is_active = 0");
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const [rows] = await query(
      `SELECT i.product_id, i.quantity_on_hand, i.quantity_reserved,
              GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) as available_quantity,
              i.min_stock_level, i.cost_value as inventory_value,
              CASE WHEN i.quantity_on_hand > 0 THEN i.cost_value / i.quantity_on_hand ELSE 0 END as average_unit_cost,
              i.updated_at,
              (SELECT COUNT(*) FROM inventory_batches b
               WHERE b.product_id = i.product_id AND b.remaining_quantity > 0) as active_batch_count,
              (SELECT MIN(b.purchase_date) FROM inventory_batches b
               WHERE b.product_id = i.product_id AND b.remaining_quantity > 0) as oldest_active_batch_date,
              (SELECT MAX(b.purchase_date) FROM inventory_batches b
               WHERE b.product_id = i.product_id AND b.source_type = 'PURCHASE'
                 AND b.remaining_quantity > 0) as latest_purchase_date,
              COALESCE(NULLIF(p.name, ''), CONCAT_WS(' ', p.brand, p.model)) as name,
              p.sku, p.brand, p.model, p.is_active, c.name as category_name
       FROM inventory i
       JOIN products p ON p.id = i.product_id
       LEFT JOIN categories c ON c.id = p.category_id
       ${whereSql}
       ORDER BY p.name ASC`,
      params
    );
    return success(res, rows);
  } catch (err) { next(err); }
};

const inventoryBatches = async (req, res, next) => {
  try {
    const productId = Number(req.params.productId);
    if (!Number.isSafeInteger(productId) || productId <= 0) {
      return error(res, "Invalid product ID", 400);
    }
    const [rows] = await query(
      `SELECT b.id, b.source_type, b.product_id, b.purchase_id, b.purchase_item_id,
              b.purchase_date, b.purchase_timestamp, b.quantity_purchased,
              b.remaining_quantity, b.unit_cost,
              ROUND(b.remaining_quantity * b.unit_cost, 2) as remaining_value,
              b.supplier_id, b.batch_reference, p.purchase_number, s.name as supplier_name
       FROM inventory_batches b
       LEFT JOIN purchases p ON p.id = b.purchase_id
       LEFT JOIN suppliers s ON s.id = b.supplier_id
       WHERE b.product_id = ?
       ORDER BY b.purchase_date ASC, b.purchase_timestamp ASC, b.id ASC`,
      [productId]
    );
    return success(res, rows);
  } catch (err) { next(err); }
};

const inventorySummary = async (req, res, next) => {
  try {
    const [rows] = await query(
      `SELECT COUNT(*) as product_count,
              COALESCE(SUM(i.quantity_on_hand), 0) as quantity_on_hand,
              COALESCE(SUM(i.quantity_reserved), 0) as quantity_reserved,
              COALESCE(SUM(GREATEST(i.quantity_on_hand - i.quantity_reserved, 0)), 0) as available_quantity,
              COALESCE(SUM(i.cost_value), 0) as inventory_value,
              COALESCE(SUM(GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) > 0
                AND GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) <= i.min_stock_level), 0) as low_stock_count,
              COALESCE(SUM(GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) = 0), 0) as out_of_stock_count,
              (SELECT COUNT(*) FROM inventory_batches b
               WHERE b.source_type = 'PURCHASE' AND b.remaining_quantity > 0) as active_purchase_batch_count,
              (SELECT MIN(b.purchase_date) FROM inventory_batches b
               WHERE b.source_type = 'PURCHASE' AND b.remaining_quantity > 0) as oldest_purchase_date,
              (SELECT MAX(b.purchase_date) FROM inventory_batches b
               WHERE b.source_type = 'PURCHASE' AND b.remaining_quantity > 0) as latest_purchase_date
       FROM inventory i
       JOIN products p ON p.id = i.product_id`
    );
    return success(res, rows[0]);
  } catch (err) { next(err); }
};

const lowStock = async (req, res, next) => {
  try {
    const [rows] = await query(
      `SELECT i.product_id, i.quantity_on_hand, i.quantity_reserved,
              GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) as available_quantity,
              i.min_stock_level,
              COALESCE(NULLIF(p.name, ''), CONCAT_WS(' ', p.brand, p.model)) as name,
              p.sku, p.brand, p.model
       FROM inventory i JOIN products p ON p.id = i.product_id
       WHERE GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) > 0
         AND GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) <= i.min_stock_level
       ORDER BY available_quantity ASC, p.name ASC`
    );
    return success(res, rows);
  } catch (err) { next(err); }
};

const outOfStock = async (req, res, next) => {
  try {
    const [rows] = await query(
      `SELECT i.product_id, i.quantity_on_hand, i.quantity_reserved,
              GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) as available_quantity,
              i.min_stock_level,
              COALESCE(NULLIF(p.name, ''), CONCAT_WS(' ', p.brand, p.model)) as name,
              p.sku, p.brand, p.model
       FROM inventory i JOIN products p ON p.id = i.product_id
       WHERE GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) = 0
       ORDER BY p.name ASC`
    );
    return success(res, rows);
  } catch (err) { next(err); }
};

const stockAdjustment = async (req, res, next) => {
  try {
    const {
      product_id, quantity, movement_type, reason, reference_type,
      reference_id, reference_number, unit_cost, batch_id, sale_item_id,
      approved_for_resale,
    } = req.body;
    const allowedTypes = ["Manual Adjustment", "Damaged", "Lost", "Customer Return", "Supplier Return"];
    if (!product_id || !movement_type || !allowedTypes.includes(movement_type)) {
      return error(res, "A product and valid adjustment type are required", 400);
    }
    if (!reason || !String(reason).trim()) return error(res, "A reason is required", 400);

    const enteredQuantity = Number(quantity);
    if (!Number.isInteger(enteredQuantity) || enteredQuantity === 0) {
      return error(res, "Quantity must be a non-zero whole number", 400);
    }
    if (movement_type === "Supplier Return" && !batch_id) {
      return error(res, "Select the original purchase batch for a supplier return", 400);
    }
    if (movement_type === "Customer Return" &&
        (!batch_id || !sale_item_id || ![true, 1, "true", "1"].includes(approved_for_resale))) {
      return error(res, "A customer return requires its original sale item and batch, and resale approval", 400);
    }

    let delta;
    if (movement_type === "Manual Adjustment") {
      delta = enteredQuantity;
    } else {
      if (enteredQuantity < 0) return error(res, "Enter a positive quantity for this adjustment type", 400);
      delta = movement_type === "Customer Return" ? enteredQuantity : -enteredQuantity;
    }

    await transaction(async (conn) => {
      const adjustment = await adjustOnHand(conn, {
        productId: Number(product_id),
        delta,
        movementType: movement_type,
        reason: String(reason).trim(),
        referenceType: reference_type,
        referenceId: reference_id ? Number(reference_id) : null,
        referenceNumber: reference_number,
        userId: req.user.id,
        unitCost: unit_cost,
        batchId: batch_id ? Number(batch_id) : null,
        saleItemId: sale_item_id ? Number(sale_item_id) : null,
      });
      if (adjustment.returnDetails) {
        await conn.query(
          `INSERT INTO income_records
            (reference_type, reference_id, category, description, amount, income_date,
             payment_method, customer_id, recorded_by)
           SELECT 'sale_return', s.id, 'Product Sales', ?, ?, CURRENT_DATE(),
                  s.payment_method, s.customer_id, ?
           FROM sales s
           WHERE s.id = ?`,
          [
            `Resale-approved return for ${adjustment.returnDetails.saleNumber}`,
            -adjustment.returnDetails.revenue,
            req.user.id,
            adjustment.returnDetails.saleId,
          ]
        );
      }
      if (adjustment.supplierReturnDetails) {
        const credit = adjustment.supplierReturnDetails;
        await conn.query(
          `INSERT INTO supplier_return_credits
            (inventory_batch_id, purchase_id, supplier_id, product_id, quantity,
             unit_cost, credit_amount, reference_number, reason, recorded_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            credit.batchId,
            credit.purchaseId,
            credit.supplierId,
            credit.productId,
            credit.quantity,
            credit.unitCost,
            credit.creditAmount,
            reference_number || null,
            String(reason).trim(),
            req.user.id,
          ]
        );
        const [result] = await conn.query(
          "UPDATE suppliers SET outstanding_balance = outstanding_balance - ? WHERE id = ?",
          [credit.creditAmount, credit.supplierId]
        );
        if (result.affectedRows !== 1) {
          throw Object.assign(new Error("Supplier balance could not be updated for this return"), { statusCode: 409 });
        }
      }
    });
    return success(res, null, "Inventory adjustment recorded");
  } catch (err) { next(err); }
};

const updateMinimumStock = async (req, res, next) => {
  try {
    const minimum = Number(req.body.min_stock_level);
    if (!Number.isInteger(minimum) || minimum < 0) {
      return error(res, "Minimum stock level must be a non-negative whole number", 400);
    }

    await transaction(async (conn) => {
      const [rows] = await conn.query(
        "SELECT product_id FROM inventory WHERE product_id = ? FOR UPDATE",
        [req.params.productId]
      );
      if (!rows.length) throw Object.assign(new Error("Inventory record not found"), { statusCode: 404 });
      await conn.query(
        "UPDATE inventory SET min_stock_level = ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ?",
        [minimum, req.params.productId]
      );
    });
    return success(res, null, "Minimum stock level updated");
  } catch (err) { next(err); }
};

const movementsList = async (req, res, next) => {
  try {
    const { page = 1, limit = 50, product_id, movement_type, start_date, end_date } = req.query;
    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const take = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));
    const offset = (currentPage - 1) * take;
    const where = [];
    const params = [];
    if (product_id) { where.push("im.product_id = ?"); params.push(product_id); }
    if (movement_type) { where.push("im.movement_type = ?"); params.push(movement_type); }
    if (start_date) { where.push("im.created_at >= ?"); params.push(`${start_date} 00:00:00`); }
    if (end_date) { where.push("im.created_at < DATE_ADD(?, INTERVAL 1 DAY)"); params.push(end_date); }
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const [rows] = await query(
      `SELECT im.id, im.product_id, im.movement_type, im.quantity, im.previous_quantity,
              im.new_quantity, im.reason, im.reference_type, im.reference_id,
              im.reference_number, im.user_id, im.created_at,
              COALESCE(NULLIF(p.name, ''), CONCAT_WS(' ', p.brand, p.model)) as product_name,
              p.sku, CONCAT_WS(' ', u.first_name, u.last_name) as employee_name
       FROM inventory_movements im
       LEFT JOIN products p ON p.id = im.product_id
       LEFT JOIN users u ON u.id = im.user_id
       ${whereSql}
       ORDER BY im.created_at DESC, im.id DESC
       LIMIT ? OFFSET ?`,
      [...params, take, offset]
    );
    const [[{ count }]] = await query(
      `SELECT COUNT(*) as count FROM inventory_movements im ${whereSql}`,
      params
    );
    return success(res, { data: rows, total: Number(count), page: currentPage, limit: take });
  } catch (err) { next(err); }
};

module.exports = {
  inventoryList, inventoryBatches, inventorySummary, lowStock, outOfStock,
  stockAdjustment, updateMinimumStock, movementsList
};
