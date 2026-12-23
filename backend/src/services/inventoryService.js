const { randomUUID } = require("crypto");
const {
  createInventoryBatch,
  consumeFifoBatches,
  restoreSaleReturnBatch,
  getInventoryBatchValue,
} = require("./fifoInventoryService");

const inventoryError = (message, statusCode = 400) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const aggregateItems = (items) => {
  const quantities = new Map();
  for (const item of items) {
    const productId = Number(item.product_id);
    const quantity = Number(item.quantity);
    if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(quantity) || quantity <= 0) {
      throw inventoryError("Product IDs and quantities must be positive integers");
    }
    quantities.set(productId, (quantities.get(productId) || 0) + quantity);
  }
  return Array.from(quantities, ([product_id, quantity]) => ({ product_id, quantity }))
    .sort((a, b) => a.product_id - b.product_id);
};

const lockInventory = async (conn, productId) => {
  const [rows] = await conn.query(
    `SELECT i.product_id, i.quantity_on_hand, i.quantity_reserved, i.cost_value,
            i.min_stock_level, p.name, p.selling_price, p.purchase_cost, p.is_active
     FROM inventory i
     JOIN products p ON p.id = i.product_id
     WHERE i.product_id = ?
     FOR UPDATE`,
    [productId]
  );
  if (!rows.length) throw inventoryError("Inventory record not found for product", 404);
  return rows[0];
};

const recordMovement = async (conn, stock, {
  type, quantity, newQuantity, reason, referenceType, referenceId, referenceNumber, userId,
}) => {
  await conn.query(
    `INSERT INTO inventory_movements
      (product_id, movement_type, quantity, previous_quantity, new_quantity, reason,
       reference_type, reference_id, reference_number, user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      stock.product_id, type, Math.abs(quantity), stock.quantity_on_hand, newQuantity,
      reason || null, referenceType || null, referenceId || null,
      referenceNumber || null, userId || null,
    ]
  );
};

const adjustOnHand = async (conn, {
  productId, delta, movementType, reason, referenceType, referenceId, referenceNumber,
  userId, unitCost, batchId, saleItemId, saleId, sourceType, purchaseId,
  purchaseItemId, purchaseDate, purchaseTimestamp, supplierId, batchReference,
}) => {
  if (!Number.isInteger(delta) || delta === 0) throw inventoryError("Stock change must be a non-zero integer");
  const stock = await lockInventory(conn, productId);
  const oldQuantity = Number(stock.quantity_on_hand);
  const available = oldQuantity - Number(stock.quantity_reserved);
  if (delta < 0 && Math.abs(delta) > available) {
    throw inventoryError("The adjustment exceeds available stock", 409);
  }

  let costOfGoods = 0;
  let returnDetails = null;
  let supplierReturnDetails = null;

  if (delta > 0) {
    if (movementType === "Customer Return") {
      if (!batchId || !saleItemId) {
        throw inventoryError("A customer return requires its original sale item and inventory batch", 400);
      }
      returnDetails = await restoreSaleReturnBatch(conn, {
        productId,
        batchId: Number(batchId),
        saleItemId: Number(saleItemId),
        quantity: delta,
        referenceNumber,
        userId,
      });
    } else {
      if (movementType === "Manual Adjustment" &&
          (unitCost === undefined || unitCost === null || unitCost === "")) {
        throw inventoryError("Unit cost is required for a positive inventory adjustment", 400);
      }
      const currentAverageCost = oldQuantity > 0
        ? Number(stock.cost_value) / oldQuantity
        : 0;
      const receiptCost = unitCost === undefined || unitCost === null || unitCost === ""
        ? currentAverageCost
        : Number(unitCost);
      if (!Number.isFinite(receiptCost) || receiptCost < 0) {
        throw inventoryError("Unit cost must be a non-negative number");
      }
      if (oldQuantity === 0 && receiptCost === 0 &&
          (unitCost === undefined || unitCost === null || unitCost === "")) {
        throw inventoryError("Unit cost is required when receiving the first stock");
      }
      const normalizedSourceType = sourceType || (movementType === "Purchase" ? "PURCHASE" : "ADJUSTMENT");
      const defaultBatchReference = `${normalizedSourceType}-${productId}-${randomUUID()}`;
      await createInventoryBatch(conn, {
        sourceType: normalizedSourceType,
        productId,
        purchaseId,
        purchaseItemId,
        purchaseDate,
        purchaseTimestamp,
        quantity: delta,
        unitCost: receiptCost,
        supplierId,
        batchReference: batchReference || defaultBatchReference,
        createdBy: userId,
        movementType,
        referenceType,
        referenceId,
        referenceNumber,
      });
    }
  } else {
    if (movementType === "Supplier Return" && !batchId) {
      throw inventoryError("A supplier return must identify its original purchase batch", 400);
    }
    const consumption = await consumeFifoBatches(conn, {
      productId,
      quantity: Math.abs(delta),
      movementType,
      referenceType,
      referenceId,
      referenceNumber,
      userId,
      saleId,
      saleItemId,
      batchId: batchId ? Number(batchId) : null,
    });
    costOfGoods = consumption.totalCost;
    if (movementType === "Supplier Return") {
      const allocation = consumption.allocations[0];
      if (!allocation?.purchase_id || !allocation?.supplier_id) {
        throw inventoryError("The selected batch is not linked to an original supplier purchase", 409);
      }
      supplierReturnDetails = {
        batchId: allocation.inventory_batch_id,
        purchaseId: allocation.purchase_id,
        supplierId: allocation.supplier_id,
        productId: Number(productId),
        quantity: Math.abs(delta),
        unitCost: allocation.unit_cost,
        creditAmount: consumption.totalCost,
      };
    }
  }

  const newQuantity = oldQuantity + delta;
  const newValue = await getInventoryBatchValue(conn, productId);
  await conn.query(
    "UPDATE inventory SET quantity_on_hand = ?, cost_value = ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ?",
    [newQuantity, newValue, productId]
  );
  await recordMovement(conn, stock, {
    type: movementType,
    quantity: delta,
    newQuantity,
    reason,
    referenceType,
    referenceId,
    referenceNumber,
    userId,
  });

  return {
    stock,
    newQuantity,
    costOfGoods,
    returnDetails,
    supplierReturnDetails,
    averageCost: newQuantity > 0 ? newValue / newQuantity : 0,
  };
};

const assertOrderStockAvailable = async (conn, items) => {
  const aggregated = aggregateItems(items);
  for (const item of aggregated) {
    const stock = await lockInventory(conn, item.product_id);
    if (!stock.is_active) throw inventoryError(`Product ${stock.name} is archived`, 409);
    const available = Number(stock.quantity_on_hand) - Number(stock.quantity_reserved);
    if (available < item.quantity) throw inventoryError(`Insufficient available stock for ${stock.name}`, 409);
  }
  return aggregated;
};

const reserveOrderStock = async (conn, { orderId, orderNumber, items, userId }) => {
  const aggregated = aggregateItems(items);
  const [existing] = await conn.query(
    "SELECT COUNT(*) as active_count FROM stock_reservations WHERE order_id = ? AND status = 'Active'",
    [orderId]
  );
  if (Number(existing[0].active_count) > 0) throw inventoryError("Order stock is already reserved", 409);

  for (const item of aggregated) {
    const stock = await lockInventory(conn, item.product_id);
    const available = Number(stock.quantity_on_hand) - Number(stock.quantity_reserved);
    if (available < item.quantity) throw inventoryError(`Insufficient available stock for ${stock.name}`, 409);
    await conn.query(
      "UPDATE inventory SET quantity_reserved = quantity_reserved + ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ?",
      [item.quantity, item.product_id]
    );
    await conn.query(
      "INSERT INTO stock_reservations (product_id, order_id, quantity, status) VALUES (?, ?, ?, 'Active')",
      [item.product_id, orderId, item.quantity]
    );
    await recordMovement(conn, stock, {
      type: "Reserved",
      quantity: item.quantity,
      newQuantity: stock.quantity_on_hand,
      reason: "Order stock reserved",
      referenceType: "order",
      referenceId: orderId,
      referenceNumber: orderNumber,
      userId,
    });
  }
};

const releaseOrderStock = async (conn, { orderId, orderNumber, userId }) => {
  const [reservations] = await conn.query(
    "SELECT id, product_id, quantity FROM stock_reservations WHERE order_id = ? AND status = 'Active' ORDER BY product_id ASC FOR UPDATE",
    [orderId]
  );
  for (const reservation of reservations) {
    const stock = await lockInventory(conn, reservation.product_id);
    if (Number(stock.quantity_reserved) < Number(reservation.quantity)) {
      throw inventoryError("Reserved stock is inconsistent; cancellation was not applied", 409);
    }
    await conn.query(
      "UPDATE inventory SET quantity_reserved = quantity_reserved - ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ?",
      [reservation.quantity, reservation.product_id]
    );
    await conn.query("UPDATE stock_reservations SET status = 'Released', released_at = CURRENT_TIMESTAMP WHERE id = ?", [reservation.id]);
    await recordMovement(conn, stock, {
      type: "Released Reservation",
      quantity: reservation.quantity,
      newQuantity: stock.quantity_on_hand,
      reason: "Order cancelled; reservation released",
      referenceType: "order",
      referenceId: orderId,
      referenceNumber: orderNumber,
      userId,
    });
  }
};

const fulfillOrderStock = async (conn, { orderId, orderNumber, userId, items }) => {
  const expectedItems = aggregateItems(items);
  if (!expectedItems.length) throw inventoryError("An order without items cannot be completed", 409);

  let [reservations] = await conn.query(
    "SELECT id, product_id, quantity FROM stock_reservations WHERE order_id = ? AND status = 'Active' ORDER BY product_id ASC FOR UPDATE",
    [orderId]
  );
  if (!reservations.length) {
    await reserveOrderStock(conn, { orderId, orderNumber, items: expectedItems, userId });
    [reservations] = await conn.query(
      "SELECT id, product_id, quantity FROM stock_reservations WHERE order_id = ? AND status = 'Active' ORDER BY product_id ASC FOR UPDATE",
      [orderId]
    );
  }

  const expectedByProduct = new Map(expectedItems.map((item) => [item.product_id, item.quantity]));
  const reservedByProduct = new Map();
  for (const reservation of reservations) {
    reservedByProduct.set(
      Number(reservation.product_id),
      (reservedByProduct.get(Number(reservation.product_id)) || 0) + Number(reservation.quantity)
    );
  }
  if (expectedByProduct.size !== reservedByProduct.size ||
      Array.from(expectedByProduct).some(([productId, quantity]) => reservedByProduct.get(productId) !== quantity)) {
    throw inventoryError("Reserved stock does not match the order items; completion was not applied", 409);
  }

  let costOfGoods = 0;
  for (const reservation of reservations) {
    const stock = await lockInventory(conn, reservation.product_id);
    if (Number(stock.quantity_reserved) < Number(reservation.quantity) ||
        Number(stock.quantity_on_hand) < Number(reservation.quantity)) {
      throw inventoryError("Reserved stock is inconsistent; order was not completed", 409);
    }
    const consumption = await consumeFifoBatches(conn, {
      productId: Number(reservation.product_id),
      quantity: Number(reservation.quantity),
      movementType: "Sale",
      referenceType: "order",
      referenceId: orderId,
      referenceNumber: orderNumber,
      userId,
    });
    const costRemoved = consumption.totalCost;
    const newQuantity = Number(stock.quantity_on_hand) - Number(reservation.quantity);
    const newValue = await getInventoryBatchValue(conn, Number(reservation.product_id));
    await conn.query(
      `UPDATE inventory
       SET quantity_on_hand = ?, quantity_reserved = quantity_reserved - ?, cost_value = ?, updated_at = CURRENT_TIMESTAMP
       WHERE product_id = ?`,
      [newQuantity, reservation.quantity, newValue, reservation.product_id]
    );
    await conn.query("UPDATE stock_reservations SET status = 'Fulfilled', released_at = CURRENT_TIMESTAMP WHERE id = ?", [reservation.id]);
    await recordMovement(conn, stock, {
      type: "Sale",
      quantity: reservation.quantity,
      newQuantity,
      reason: "Confirmed order completed",
      referenceType: "order",
      referenceId: orderId,
      referenceNumber: orderNumber,
      userId,
    });
    costOfGoods += costRemoved;

    const [orderLines] = await conn.query(
      "SELECT id, quantity FROM order_items WHERE order_id = ? AND product_id = ? ORDER BY id ASC FOR UPDATE",
      [orderId, reservation.product_id]
    );
    let remainingLineCost = costRemoved;
    for (let index = 0; index < orderLines.length; index += 1) {
      const line = orderLines[index];
      const lineCost = index === orderLines.length - 1
        ? Number(remainingLineCost.toFixed(2))
        : Number((costRemoved * Number(line.quantity) / Number(reservation.quantity)).toFixed(2));
      remainingLineCost -= lineCost;
      await conn.query(
        "UPDATE order_items SET cost_price = ?, total_cost = ? WHERE id = ?",
        [Number((lineCost / Number(line.quantity)).toFixed(2)), lineCost, line.id]
      );
    }
  }
  await conn.query("UPDATE orders SET cogs = ? WHERE id = ?", [Number(costOfGoods.toFixed(2)), orderId]);
  return costOfGoods;
};

module.exports = {
  inventoryError,
  aggregateItems,
  lockInventory,
  adjustOnHand,
  assertOrderStockAvailable,
  reserveOrderStock,
  releaseOrderStock,
  fulfillOrderStock,
};
