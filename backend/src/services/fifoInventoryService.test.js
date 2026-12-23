const assert = require("node:assert/strict");
const test = require("node:test");
const { planFifoAllocation } = require("./fifoInventoryService");

test("allocates across FIFO batches and consumes the remaining older batch next", () => {
  const batches = [
    { id: 1, remaining_quantity: 10, unit_cost: 40000 },
    { id: 2, remaining_quantity: 5, unit_cost: 45000 },
    { id: 3, remaining_quantity: 8, unit_cost: 43000 },
  ];

  const firstSale = planFifoAllocation(batches, 12);
  assert.deepEqual(
    firstSale.map(({ inventory_batch_id, quantity }) => ({ inventory_batch_id, quantity })),
    [{ inventory_batch_id: 1, quantity: 10 }, { inventory_batch_id: 2, quantity: 2 }]
  );
  assert.equal(firstSale.reduce((total, allocation) => total + allocation.total_cost, 0), 490000);

  for (const allocation of firstSale) {
    const batch = batches.find(({ id }) => id === allocation.inventory_batch_id);
    batch.remaining_quantity -= allocation.quantity;
  }
  assert.deepEqual(
    planFifoAllocation(batches, 4).map(({ inventory_batch_id, quantity }) => ({
      inventory_batch_id,
      quantity,
    })),
    [{ inventory_batch_id: 2, quantity: 3 }, { inventory_batch_id: 3, quantity: 1 }]
  );
  assert.equal(
    batches.reduce((total, batch) => total + batch.remaining_quantity * batch.unit_cost, 0),
    479000
  );
  assert.equal(batches.reduce((total, batch) => total + batch.remaining_quantity, 0), 11);
});

test("rejects a sale when available batch quantity is insufficient", () => {
  assert.throws(
    () => planFifoAllocation([{ id: 1, remaining_quantity: 2, unit_cost: 10 }], 3),
    /Insufficient FIFO batch stock available/
  );
});
