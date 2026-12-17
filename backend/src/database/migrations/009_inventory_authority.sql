ALTER TABLE inventory ADD COLUMN IF NOT EXISTS min_stock_level INT NOT NULL DEFAULT 0;

UPDATE inventory i
JOIN products p ON p.id = i.product_id
SET i.min_stock_level = p.min_stock_level,
    i.cost_value = i.quantity_on_hand * p.purchase_cost;

INSERT INTO inventory (product_id, quantity_on_hand, quantity_reserved, cost_value, min_stock_level)
SELECT p.id, p.stock_quantity, 0, p.stock_quantity * p.purchase_cost, p.min_stock_level
FROM products p
LEFT JOIN inventory i ON i.product_id = p.id
WHERE i.product_id IS NULL;

ALTER TABLE products DROP COLUMN IF EXISTS stock_quantity;
ALTER TABLE products DROP COLUMN IF EXISTS min_stock_level;
