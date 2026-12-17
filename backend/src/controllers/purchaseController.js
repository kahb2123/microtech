const { query, transaction } = require("../config/db");
const { success, error } = require("../utils/apiResponse");
const { adjustOnHand } = require("../services/inventoryService");

const requestError = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });

const purchaseList = async (req, res, next) => {
  try {
    const [rows] = await query(
      `SELECT p.*, s.name as supplier_name
       FROM purchases p
       LEFT JOIN suppliers s ON s.id = p.supplier_id
       ORDER BY p.created_at DESC`
    );
    return success(res, rows);
  } catch (err) { next(err); }
};

const purchaseGet = async (req, res, next) => {
  try {
    const [purchases] = await query(
      "SELECT * FROM purchases WHERE id = ? OR purchase_number = ?",
      [req.params.id, req.params.id]
    );
    if (!purchases.length) return error(res, "Purchase not found", 404);
    const purchase = purchases[0];
    const [items] = await query(
      `SELECT pi.*, COALESCE(NULLIF(p.name, ''), CONCAT_WS(' ', p.brand, p.model)) as name, p.sku
       FROM purchase_items pi
       JOIN products p ON p.id = pi.product_id
       WHERE pi.purchase_id = ?
       ORDER BY p.name`,
      [purchase.id]
    );
    return success(res, { ...purchase, items });
  } catch (err) { next(err); }
};

const purchaseCreate = async (req, res, next) => {
  try {
    const {
      supplier_id, purchase_date, payment_method, additional_costs = 0, notes, items,
    } = req.body;
    if (!supplier_id || !purchase_date || !Array.isArray(items) || !items.length) {
      return error(res, "Supplier, purchase date, and at least one product are required", 400);
    }

    let itemTotal = 0;
    for (const item of items) {
      const quantity = Number(item.quantity);
      const unitCost = Number(item.unit_cost);
      if (!Number.isInteger(quantity) || quantity <= 0 || !Number.isFinite(unitCost) || unitCost < 0) {
        return error(res, "Each purchase item requires a positive whole quantity and non-negative unit cost", 400);
      }
      itemTotal += quantity * unitCost;
    }
    const additionalCosts = Number(additional_costs);
    if (!Number.isFinite(additionalCosts) || additionalCosts < 0) {
      return error(res, "Additional costs must be a non-negative number", 400);
    }

    let purchaseId;
    await transaction(async (conn) => {
      const purchaseNumber = `PUR${Date.now()}`;
      const totalAmount = itemTotal + additionalCosts;
      const [result] = await conn.query(
        `INSERT INTO purchases
          (purchase_number, supplier_id, purchase_date, payment_method, total_amount,
           additional_costs, notes, status, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'Ordered', ?)`,
        [
          purchaseNumber, supplier_id, purchase_date, payment_method || null, totalAmount,
          additionalCosts, notes || null, req.user.id,
        ]
      );
      purchaseId = result.insertId;

      for (const item of items) {
        const [products] = await conn.query("SELECT id FROM products WHERE id = ?", [item.product_id]);
        if (!products.length) throw requestError(`Product ${item.product_id} does not exist`, 404);
        const quantity = Number(item.quantity);
        const unitCost = Number(item.unit_cost);
        await conn.query(
          `INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_cost, total_cost, received_quantity)
           VALUES (?, ?, ?, ?, ?, 0)`,
          [purchaseId, item.product_id, quantity, unitCost, quantity * unitCost]
        );
      }
    });
    return success(res, { id: purchaseId }, "Purchase created", 201);
  } catch (err) { next(err); }
};

const purchaseReceive = async (req, res, next) => {
  try {
    await transaction(async (conn) => {
      const [purchases] = await conn.query("SELECT * FROM purchases WHERE id = ? FOR UPDATE", [req.params.id]);
      if (!purchases.length) throw requestError("Purchase not found", 404);
      const purchase = purchases[0];
      if (!["Ordered", "Partially Received"].includes(purchase.status)) {
        throw requestError(`A ${purchase.status.toLowerCase()} purchase cannot be received`, 409);
      }

      const [items] = await conn.query(
        "SELECT * FROM purchase_items WHERE purchase_id = ? ORDER BY product_id ASC, id ASC FOR UPDATE",
        [purchase.id]
      );
      const remainingItems = items
        .map((item) => ({ ...item, remaining: Number(item.quantity) - Number(item.received_quantity) }))
        .filter((item) => item.remaining > 0);
      if (!remainingItems.length) throw requestError("This purchase has no remaining quantities to receive", 409);

      const originalItemTotal = items.reduce((sum, item) => sum + Number(item.total_cost), 0);
      for (const item of remainingItems) {
        const itemValue = Number(item.unit_cost) * item.remaining;
        const allocatedAdditionalCost = originalItemTotal > 0
          ? Number(purchase.additional_costs) * itemValue / originalItemTotal
          : 0;
        const unitCost = Number(item.unit_cost) + allocatedAdditionalCost / item.remaining;
        await adjustOnHand(conn, {
          productId: Number(item.product_id),
          delta: item.remaining,
          movementType: "Purchase",
          reason: "Purchase received",
          referenceType: "purchase",
          referenceId: purchase.id,
          referenceNumber: purchase.purchase_number,
          userId: req.user.id,
          unitCost,
        });
        await conn.query(
          "UPDATE purchase_items SET received_quantity = quantity WHERE id = ?",
          [item.id]
        );
      }
      await conn.query(
        "UPDATE purchases SET status = 'Received', received_at = CURRENT_TIMESTAMP WHERE id = ?",
        [purchase.id]
      );
    });
    return success(res, null, "Purchase received and inventory updated");
  } catch (err) { next(err); }
};

module.exports = { purchaseList, purchaseGet, purchaseCreate, purchaseReceive };
