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
              COALESCE(SUM(GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) = 0), 0) as out_of_stock_count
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
      reference_id, reference_number, unit_cost,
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

    let delta;
    if (movement_type === "Manual Adjustment") {
      delta = enteredQuantity;
    } else {
      if (enteredQuantity < 0) return error(res, "Enter a positive quantity for this adjustment type", 400);
      delta = movement_type === "Customer Return" ? enteredQuantity : -enteredQuantity;
    }

    await transaction(async (conn) => {
      await adjustOnHand(conn, {
        productId: Number(product_id),
        delta,
        movementType: movement_type,
        reason: String(reason).trim(),
        referenceType: reference_type,
        referenceId: reference_id ? Number(reference_id) : null,
        referenceNumber: reference_number,
        userId: req.user.id,
        unitCost: unit_cost,
      });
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
  inventoryList, inventorySummary, lowStock, outOfStock, stockAdjustment, updateMinimumStock, movementsList
};
