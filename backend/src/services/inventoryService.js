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
  productId, delta, movementType, reason, referenceType, referenceId, referenceNumber, userId, unitCost,
}) => {
  if (!Number.isInteger(delta) || delta === 0) throw inventoryError("Stock change must be a non-zero integer");
  const stock = await lockInventory(conn, productId);
  const available = stock.quantity_on_hand - stock.quantity_reserved;
  if (delta < 0 && Math.abs(delta) > available) {
    throw inventoryError("The adjustment exceeds available stock", 409);
  }

  const oldQuantity = Number(stock.quantity_on_hand);
  const oldValue = Number(stock.cost_value);
  const averageCost = oldQuantity > 0 ? oldValue / oldQuantity : 0;
  let newValue;
  let costOfGoods = 0;

  if (delta > 0) {
    const receiptCost = unitCost === undefined || unitCost === null || unitCost === ""
      ? averageCost
      : Number(unitCost);
    if (!Number.isFinite(receiptCost) || receiptCost < 0) throw inventoryError("Unit cost must be a non-negative number");
    if (oldQuantity === 0 && receiptCost === 0) throw inventoryError("Unit cost is required when receiving the first stock");
    newValue = oldValue + delta * receiptCost;
  } else {
    costOfGoods = averageCost * Math.abs(delta);
    newValue = oldValue - costOfGoods;
  }

  const newQuantity = oldQuantity + delta;
  newValue = Math.max(0, Math.round((newValue + Number.EPSILON) * 100) / 100);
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

  return { stock, newQuantity, costOfGoods, averageCost: newQuantity > 0 ? newValue / newQuantity : 0 };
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
    const averageCost = Number(stock.quantity_on_hand) > 0
      ? Number(stock.cost_value) / Number(stock.quantity_on_hand)
      : 0;
    const costRemoved = averageCost * Number(reservation.quantity);
    const newQuantity = Number(stock.quantity_on_hand) - Number(reservation.quantity);
    const newValue = Math.max(0, Math.round((Number(stock.cost_value) - costRemoved + Number.EPSILON) * 100) / 100);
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
  }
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
