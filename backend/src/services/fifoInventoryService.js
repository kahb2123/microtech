const fifoError = (message, statusCode = 409) => Object.assign(new Error(message), { statusCode });
const roundMoney = (value) => Number((Math.round((value + Number.EPSILON) * 100) / 100).toFixed(2));

const planFifoAllocation = (batches, quantity) => {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw fifoError("FIFO quantity must be a positive whole number", 400);
  }

  let remaining = quantity;
  const allocations = [];
  for (const batch of batches) {
    if (remaining === 0) break;
    const available = Number(batch.remaining_quantity);
    if (available <= 0) continue;

    const allocatedQuantity = Math.min(available, remaining);
    const unitCost = Number(batch.unit_cost);
    if (!Number.isFinite(unitCost) || unitCost < 0) {
      throw fifoError(`Inventory batch ${batch.id} has an invalid unit cost`);
    }
    allocations.push({
      inventory_batch_id: Number(batch.id),
      quantity: allocatedQuantity,
      unit_cost: unitCost,
      total_cost: roundMoney(allocatedQuantity * unitCost),
    });
    remaining -= allocatedQuantity;
  }

  if (remaining > 0) throw fifoError("Insufficient FIFO batch stock available", 409);
  return allocations;
};

const createInventoryBatch = async (conn, {
  sourceType,
  productId,
  purchaseId = null,
  purchaseItemId = null,
  purchaseDate = null,
  purchaseTimestamp = null,
  quantity,
  unitCost,
  supplierId = null,
  batchReference,
  createdBy = null,
  movementType,
  referenceType = null,
  referenceId = null,
  referenceNumber = null,
}) => {
  if (!Number.isSafeInteger(Number(quantity)) || Number(quantity) <= 0) {
    throw fifoError("Inventory batch quantity must be a positive whole number", 400);
  }
  const cost = Number(unitCost);
  if (!Number.isFinite(cost) || cost < 0) {
    throw fifoError("Inventory batch unit cost must be a non-negative amount", 400);
  }

  const [result] = await conn.query(
    `INSERT INTO inventory_batches
      (source_type, product_id, purchase_id, purchase_item_id, purchase_date, purchase_timestamp,
       quantity_purchased, remaining_quantity, unit_cost, supplier_id, batch_reference, created_by)
     VALUES (?, ?, ?, ?, COALESCE(?, CURRENT_DATE()), COALESCE(?, CURRENT_TIMESTAMP(6)),
       ?, ?, ?, ?, ?, ?)`,
    [
      sourceType, productId, purchaseId, purchaseItemId, purchaseDate, purchaseTimestamp,
      quantity, quantity, cost, supplierId, batchReference, createdBy,
    ]
  );
  const batchId = result.insertId;
  await conn.query(
    `INSERT INTO inventory_batch_movements
      (inventory_batch_id, product_id, movement_type, quantity_change, unit_cost, total_cost,
       reference_type, reference_id, reference_number, user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      batchId, productId, movementType, quantity, cost, roundMoney(Number(quantity) * cost),
      referenceType, referenceId, referenceNumber, createdBy,
    ]
  );
  return { id: batchId, quantity: Number(quantity), unit_cost: cost };
};

const consumeFifoBatches = async (conn, {
  productId,
  quantity,
  movementType = "Sale",
  referenceType = null,
  referenceId = null,
  referenceNumber = null,
  userId = null,
  saleId = null,
  saleItemId = null,
  batchId = null,
}) => {
  const [batches] = await conn.query(
    `SELECT id, remaining_quantity, unit_cost, purchase_id, supplier_id
     FROM inventory_batches
     WHERE product_id = ? AND remaining_quantity > 0
       ${batchId ? "AND id = ?" : ""}
     ORDER BY purchase_date ASC, purchase_timestamp ASC, id ASC
     FOR UPDATE`,
    batchId ? [productId, batchId] : [productId]
  );
  const allocations = planFifoAllocation(batches, quantity);
  const batchById = new Map(batches.map((batch) => [Number(batch.id), batch]));
  for (const allocation of allocations) {
    const batch = batchById.get(allocation.inventory_batch_id);
    allocation.purchase_id = batch.purchase_id ? Number(batch.purchase_id) : null;
    allocation.supplier_id = batch.supplier_id ? Number(batch.supplier_id) : null;
    await conn.query(
      `UPDATE inventory_batches
       SET remaining_quantity = remaining_quantity - ?
       WHERE id = ? AND remaining_quantity >= ?`,
      [allocation.quantity, allocation.inventory_batch_id, allocation.quantity]
    );
    await conn.query(
      `INSERT INTO inventory_batch_movements
        (inventory_batch_id, product_id, movement_type, quantity_change, unit_cost, total_cost,
         reference_type, reference_id, reference_number, source_sale_item_id, user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        allocation.inventory_batch_id, productId, movementType, -allocation.quantity,
        allocation.unit_cost, allocation.total_cost, referenceType, referenceId,
        referenceNumber, saleItemId, userId,
      ]
    );
    if (saleId && saleItemId) {
      await conn.query(
        `INSERT INTO sale_inventory_allocations
          (sale_id, sale_item_id, product_id, inventory_batch_id, quantity, unit_cost, total_cost)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          saleId, saleItemId, productId, allocation.inventory_batch_id,
          allocation.quantity, allocation.unit_cost, allocation.total_cost,
        ]
      );
    }
  }
  return {
    allocations,
    totalCost: roundMoney(allocations.reduce((sum, allocation) => sum + allocation.total_cost, 0)),
  };
};

const restoreSaleReturnBatch = async (conn, {
  productId,
  batchId,
  saleItemId,
  quantity,
  referenceNumber,
  userId,
}) => {
  const [saleItems] = await conn.query(
    `SELECT si.id, si.sale_id, si.product_id, si.quantity, si.unit_price,
            s.sale_number, s.sale_date
     FROM sale_items si
     JOIN sales s ON s.id = si.sale_id
     WHERE si.id = ? AND si.product_id = ?
     FOR UPDATE`,
    [saleItemId, productId]
  );
  if (!saleItems.length) throw fifoError("The selected sale item does not match this product", 400);
  const saleItem = saleItems[0];
  const [[allocation]] = await conn.query(
    `SELECT COALESCE(SUM(quantity), 0) AS quantity
     FROM sale_inventory_allocations
     WHERE sale_item_id = ? AND inventory_batch_id = ?`,
    [saleItemId, batchId]
  );
  if (Number(allocation.quantity) <= 0) {
    throw fifoError("The selected batch was not used for this sale item; its original batch cannot be verified", 409);
  }
  const [[returned]] = await conn.query(
    `SELECT COALESCE(SUM(quantity_change), 0) AS quantity
     FROM inventory_batch_movements
     WHERE source_sale_item_id = ? AND inventory_batch_id = ? AND movement_type = 'Customer Return'`,
    [saleItemId, batchId]
  );
  if (Number(allocation.quantity) - Number(returned.quantity) < quantity) {
    throw fifoError("The return quantity exceeds the amount sold from this batch", 409);
  }

  const [batches] = await conn.query(
    `SELECT id, remaining_quantity, unit_cost
     FROM inventory_batches
     WHERE id = ? AND product_id = ?
     FOR UPDATE`,
    [batchId, productId]
  );
  if (!batches.length) throw fifoError("Inventory batch not found", 404);
  const batch = batches[0];
  const unitCost = Number(batch.unit_cost);
  const totalCost = roundMoney(quantity * unitCost);

  await conn.query(
    "UPDATE inventory_batches SET remaining_quantity = remaining_quantity + ? WHERE id = ?",
    [quantity, batchId]
  );
  await conn.query(
    `INSERT INTO inventory_batch_movements
      (inventory_batch_id, product_id, movement_type, quantity_change, unit_cost, total_cost,
       reference_type, reference_id, reference_number, source_sale_item_id, user_id)
     VALUES (?, ?, 'Customer Return', ?, ?, ?, 'sale_return', ?, ?, ?, ?)`,
    [
      batchId, productId, quantity, unitCost, totalCost, saleItem.sale_id,
      referenceNumber || saleItem.sale_number, saleItemId, userId,
    ]
  );

  return {
    batchId: Number(batchId),
    unitCost,
    totalCost,
    saleId: Number(saleItem.sale_id),
    saleDate: saleItem.sale_date,
    saleNumber: saleItem.sale_number,
    revenue: roundMoney(Number(saleItem.unit_price) * quantity),
  };
};

const getInventoryBatchValue = async (conn, productId) => {
  const [[row]] = await conn.query(
    `SELECT COALESCE(SUM(remaining_quantity * unit_cost), 0) AS value
     FROM inventory_batches
     WHERE product_id = ?`,
    [productId]
  );
  return roundMoney(Number(row.value));
};

module.exports = {
  planFifoAllocation,
  createInventoryBatch,
  consumeFifoBatches,
  restoreSaleReturnBatch,
  getInventoryBatchValue,
};
