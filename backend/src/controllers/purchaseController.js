const { randomUUID } = require("crypto");
const { query, transaction } = require("../config/db");
const { success, error } = require("../utils/apiResponse");
const { adjustOnHand } = require("../services/inventoryService");

const requestError = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });
const MAX_QUANTITY = 2147483647;
const MAX_TOTAL = 9999999999999.99;

const parsePurchaseData = (body) => {
  const supplierValue = String(body.supplier_id ?? "").trim();
  const supplierId = supplierValue ? Number(supplierValue) : null;
  if (supplierId !== null && (!Number.isSafeInteger(supplierId) || supplierId <= 0)) {
    return { error: "Select a valid supplier or leave the supplier empty" };
  }

  const purchaseDate = String(body.purchase_date || "").trim();
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(purchaseDate)
    ? new Date(`${purchaseDate}T00:00:00.000Z`)
    : null;
  if (!parsedDate || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== purchaseDate) {
    return { error: "A valid purchase date is required" };
  }

  const additionalCostsText = String(body.additional_costs ?? "0").trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(additionalCostsText)) {
    return { error: "Additional costs must be a non-negative amount with up to 2 decimal places" };
  }
  const additionalCosts = Number(additionalCostsText);
  const receiveStockValue = body.receive_stock;
  if (receiveStockValue !== undefined &&
      ![true, false, 1, 0, "true", "false", "1", "0"].includes(receiveStockValue)) {
    return { error: "Receive stock must be true or false" };
  }
  const receiveStock = receiveStockValue === true || receiveStockValue === 1 ||
    receiveStockValue === "true" || receiveStockValue === "1";

  if (!Array.isArray(body.items) || !body.items.length) {
    return { error: "At least one product is required" };
  }
  const items = [];
  let itemTotal = 0;
  for (const item of body.items) {
    const productId = Number(item.product_id);
    const quantity = Number(item.quantity);
    const unitCostText = String(item.unit_cost ?? "").trim();
    if (!Number.isSafeInteger(productId) || productId <= 0 ||
        !Number.isSafeInteger(quantity) || quantity <= 0 || quantity > MAX_QUANTITY ||
        !/^\d+(?:\.\d{1,2})?$/.test(unitCostText)) {
      return { error: "Each purchase item requires a valid product, positive whole quantity, and non-negative unit cost" };
    }
    const unitCost = Number(unitCostText);
    if (!Number.isFinite(unitCost)) return { error: "Purchase unit cost must be a valid amount" };
    itemTotal += quantity * unitCost;
    items.push({ product_id: productId, quantity, unit_cost: unitCost });
  }

  const totalAmount = itemTotal + additionalCosts;
  if (!Number.isFinite(totalAmount) || totalAmount > MAX_TOTAL) {
    return { error: "Purchase total is outside the supported amount range" };
  }

  return {
    value: {
      supplierId,
      purchaseDate,
      paymentMethod: String(body.payment_method || "").trim() || null,
      additionalCosts,
      notes: body.notes || null,
      items,
      totalAmount,
      receiveStock,
    },
  };
};

const receivePurchaseItems = async (conn, purchase, items, userId) => {
  const remainingItems = items
    .map((item) => ({ ...item, remaining: Number(item.quantity) - Number(item.received_quantity) }))
    .filter((item) => item.remaining > 0);
  if (!remainingItems.length) {
    if (items.length && items.every((item) => Number(item.received_quantity) === Number(item.quantity))) {
      await conn.query(
        "UPDATE purchases SET status = 'Received', received_at = COALESCE(received_at, CURRENT_TIMESTAMP) WHERE id = ?",
        [purchase.id]
      );
      return false;
    }
    throw requestError("This purchase has no remaining quantities to receive", 409);
  }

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
      userId,
      unitCost,
      sourceType: "PURCHASE",
      purchaseId: Number(purchase.id),
      purchaseItemId: Number(item.id),
      purchaseDate: purchase.purchase_date,
      supplierId: purchase.supplier_id,
      batchReference: `PUR-${purchase.id}-ITEM-${item.id}-${randomUUID()}`,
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
  return true;
};

const assertUnreceivedPurchase = (purchase, items) => {
  if (purchase.status !== "Ordered" || purchase.payment_status !== "Unpaid" ||
      items.some((item) => Number(item.received_quantity) !== 0)) {
    throw requestError("Only unpaid, ordered purchases with no received items can be changed or deleted", 409);
  }
};

const assertNoPurchaseReferences = async (conn, purchaseId) => {
  const [payments] = await conn.query(
    "SELECT id FROM supplier_payments WHERE purchase_id = ? LIMIT 1 FOR UPDATE",
    [purchaseId]
  );
  const [genericPayments] = await conn.query(
    "SELECT id FROM payments WHERE LOWER(reference_type) = 'purchase' AND reference_id = ? LIMIT 1 FOR UPDATE",
    [purchaseId]
  );
  const [movements] = await conn.query(
    "SELECT id FROM inventory_movements WHERE reference_type = 'purchase' AND reference_id = ? LIMIT 1 FOR UPDATE",
    [purchaseId]
  );
  const [transactions] = await conn.query(
    "SELECT id FROM financial_transactions WHERE LOWER(reference_type) = 'purchase' AND reference_id = ? LIMIT 1 FOR UPDATE",
    [purchaseId]
  );
  const [journalEntries] = await conn.query(
    "SELECT id FROM journal_entries WHERE LOWER(reference_type) = 'purchase' AND reference_id = ? LIMIT 1 FOR UPDATE",
    [purchaseId]
  );
  if (payments.length || genericPayments.length || movements.length || transactions.length || journalEntries.length) {
    throw requestError("This purchase has linked payment, inventory, or accounting records and cannot be changed or deleted", 409);
  }
};

const purchaseList = async (req, res, next) => {
  try {
    const [rows] = await query(
      `SELECT p.*, s.name as supplier_name,
              (SELECT GROUP_CONCAT(DISTINCT COALESCE(NULLIF(product.name, ''), CONCAT_WS(' ', product.brand, product.model))
                 ORDER BY product.name SEPARATOR ', ')
               FROM purchase_items pi
               JOIN products product ON product.id = pi.product_id
               WHERE pi.purchase_id = p.id) AS product_names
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
    const parsed = parsePurchaseData(req.body);
    if (parsed.error) return error(res, parsed.error, 400);
    const {
      supplierId, purchaseDate, paymentMethod: suppliedPaymentMethod, additionalCosts, notes, items, totalAmount, receiveStock,
    } = parsed.value;
    const paymentMethod = suppliedPaymentMethod || "Cash";

    let purchaseId;
    await transaction(async (conn) => {
      if (supplierId !== null) {
        const [suppliers] = await conn.query("SELECT id FROM suppliers WHERE id = ? FOR UPDATE", [supplierId]);
        if (!suppliers.length) throw requestError("Supplier not found", 404);
      }
      const purchaseNumber = `PUR${Date.now()}`;
      const [result] = await conn.query(
        `INSERT INTO purchases
          (purchase_number, supplier_id, purchase_date, payment_method, total_amount, payment_status,
           additional_costs, notes, status, created_by)
          VALUES (?, ?, ?, ?, ?, 'Paid', ?, ?, 'Ordered', ?)`,
        [
          purchaseNumber, supplierId, purchaseDate, paymentMethod, totalAmount,
          additionalCosts, notes || null, req.user.id,
        ]
      );
      purchaseId = result.insertId;
      const paymentNotes = "Automatically recorded as paid when purchase was created";
      if (supplierId !== null) {
        await conn.query(
          `INSERT INTO supplier_payments
            (supplier_id, purchase_id, amount, payment_date, payment_method, reference, notes, recorded_by)
           VALUES (?, ?, ?, CURRENT_DATE(), ?, ?, ?, ?)`,
          [supplierId, purchaseId, totalAmount, paymentMethod, purchaseNumber, paymentNotes, req.user.id]
        );
      } else {
        await conn.query(
          `INSERT INTO payments
            (payment_type, reference_type, reference_id, supplier_id, amount, payment_method, payment_date, notes, recorded_by)
           VALUES ('Supplier', 'purchase', ?, NULL, ?, ?, CURRENT_DATE(), ?, ?)`,
          [purchaseId, totalAmount, paymentMethod, paymentNotes, req.user.id]
        );
      }

      for (const item of items) {
        const [products] = await conn.query("SELECT id FROM products WHERE id = ? FOR UPDATE", [item.product_id]);
        if (!products.length) throw requestError(`Product ${item.product_id} does not exist`, 404);
        await conn.query(
          `INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_cost, total_cost, received_quantity)
           VALUES (?, ?, ?, ?, ?, 0)`,
          [purchaseId, item.product_id, item.quantity, item.unit_cost, item.quantity * item.unit_cost]
        );
      }
      if (receiveStock) {
        const [purchaseRows] = await conn.query("SELECT * FROM purchases WHERE id = ? FOR UPDATE", [purchaseId]);
        const [purchaseItems] = await conn.query(
          "SELECT * FROM purchase_items WHERE purchase_id = ? ORDER BY product_id ASC, id ASC FOR UPDATE",
          [purchaseId]
        );
        await receivePurchaseItems(conn, purchaseRows[0], purchaseItems, req.user.id);
      }
    });
    return success(
      res,
      { id: purchaseId },
      receiveStock ? "Purchase created and stock received into inventory" : "Purchase order created",
      201
    );
  } catch (err) { next(err); }
};

const purchaseUpdate = async (req, res, next) => {
  try {
    const purchaseId = Number(req.params.id);
    if (!Number.isSafeInteger(purchaseId) || purchaseId <= 0) return error(res, "Invalid purchase ID", 400);
    const parsed = parsePurchaseData(req.body);
    if (parsed.error) return error(res, parsed.error, 400);
    const { supplierId, purchaseDate, paymentMethod, additionalCosts, notes, items, totalAmount } = parsed.value;

    await transaction(async (conn) => {
      const [purchases] = await conn.query("SELECT * FROM purchases WHERE id = ? FOR UPDATE", [purchaseId]);
      if (!purchases.length) throw requestError("Purchase not found", 404);
      const [currentItems] = await conn.query(
        "SELECT * FROM purchase_items WHERE purchase_id = ? ORDER BY id ASC FOR UPDATE",
        [purchaseId]
      );
      assertUnreceivedPurchase(purchases[0], currentItems);
      await assertNoPurchaseReferences(conn, purchaseId);

      if (supplierId !== null) {
        const [suppliers] = await conn.query("SELECT id FROM suppliers WHERE id = ? FOR UPDATE", [supplierId]);
        if (!suppliers.length) throw requestError("Supplier not found", 404);
      }
      for (const item of items) {
        const [products] = await conn.query("SELECT id FROM products WHERE id = ? FOR UPDATE", [item.product_id]);
        if (!products.length) throw requestError(`Product ${item.product_id} does not exist`, 404);
      }

      await conn.query(
        `UPDATE purchases
         SET supplier_id = ?, purchase_date = ?, payment_method = ?, total_amount = ?,
             additional_costs = ?, notes = ?
         WHERE id = ?`,
        [supplierId, purchaseDate, paymentMethod, totalAmount, additionalCosts, notes, purchaseId]
      );
      await conn.query("DELETE FROM purchase_items WHERE purchase_id = ?", [purchaseId]);
      for (const item of items) {
        await conn.query(
          `INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_cost, total_cost, received_quantity)
           VALUES (?, ?, ?, ?, ?, 0)`,
          [purchaseId, item.product_id, item.quantity, item.unit_cost, item.quantity * item.unit_cost]
        );
      }
    });
    return success(res, null, "Purchase updated");
  } catch (err) { next(err); }
};

const purchaseDelete = async (req, res, next) => {
  try {
    const purchaseId = Number(req.params.id);
    if (!Number.isSafeInteger(purchaseId) || purchaseId <= 0) return error(res, "Invalid purchase ID", 400);

    await transaction(async (conn) => {
      const [purchases] = await conn.query("SELECT * FROM purchases WHERE id = ? FOR UPDATE", [purchaseId]);
      if (!purchases.length) throw requestError("Purchase not found", 404);
      const [items] = await conn.query(
        "SELECT * FROM purchase_items WHERE purchase_id = ? ORDER BY id ASC FOR UPDATE",
        [purchaseId]
      );
      assertUnreceivedPurchase(purchases[0], items);
      await assertNoPurchaseReferences(conn, purchaseId);
      await conn.query("DELETE FROM purchases WHERE id = ?", [purchaseId]);
    });
    return success(res, null, "Purchase deleted");
  } catch (err) { next(err); }
};

const purchaseReceive = async (req, res, next) => {
  try {
    let alreadyReceived = false;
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
      alreadyReceived = !(await receivePurchaseItems(conn, purchase, items, req.user.id));
    });
    return success(
      res,
      null,
      alreadyReceived ? "Purchase marked received; its stock was already recorded" : "Purchase received and inventory updated"
    );
  } catch (err) { next(err); }
};

module.exports = { purchaseList, purchaseGet, purchaseCreate, purchaseUpdate, purchaseDelete, purchaseReceive };
