SET time_zone = "+03:00";

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS cogs DECIMAL(15,2) NOT NULL DEFAULT 0.00;

ALTER TABLE order_items
  ADD COLUMN IF NOT EXISTS cost_price DECIMAL(15,2) NOT NULL DEFAULT 0.00;

ALTER TABLE order_items
  ADD COLUMN IF NOT EXISTS total_cost DECIMAL(15,2) NOT NULL DEFAULT 0.00;

CREATE TABLE IF NOT EXISTS inventory_batches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  source_type ENUM('PURCHASE','OPENING','ADJUSTMENT','RETURN') NOT NULL,
  product_id INT NOT NULL,
  purchase_id INT,
  purchase_item_id INT,
  purchase_date DATE NOT NULL,
  purchase_timestamp TIMESTAMP(6) NOT NULL,
  quantity_purchased INT NOT NULL,
  remaining_quantity INT NOT NULL,
  unit_cost DECIMAL(15,6) NOT NULL,
  supplier_id INT,
  batch_reference VARCHAR(150) NOT NULL,
  created_by INT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_inventory_batches_reference (batch_reference),
  KEY idx_inventory_batches_fifo (product_id, remaining_quantity, purchase_date, purchase_timestamp, id),
  KEY idx_inventory_batches_purchase_item (purchase_item_id),
  CONSTRAINT fk_inventory_batches_product FOREIGN KEY (product_id) REFERENCES products(id),
  CONSTRAINT fk_inventory_batches_purchase FOREIGN KEY (purchase_id) REFERENCES purchases(id),
  CONSTRAINT fk_inventory_batches_purchase_item FOREIGN KEY (purchase_item_id) REFERENCES purchase_items(id),
  CONSTRAINT fk_inventory_batches_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
  CONSTRAINT fk_inventory_batches_creator FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS inventory_batch_movements (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  inventory_batch_id INT NOT NULL,
  product_id INT NOT NULL,
  movement_type VARCHAR(50) NOT NULL,
  quantity_change INT NOT NULL,
  unit_cost DECIMAL(15,6) NOT NULL,
  total_cost DECIMAL(15,2) NOT NULL,
  reference_type VARCHAR(50),
  reference_id INT,
  reference_number VARCHAR(100),
  source_sale_item_id INT,
  user_id INT,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  KEY idx_batch_movements_batch_time (inventory_batch_id, created_at, id),
  KEY idx_batch_movements_reference (reference_type, reference_id),
  KEY idx_batch_movements_sale_item (source_sale_item_id, movement_type),
  CONSTRAINT fk_batch_movements_batch FOREIGN KEY (inventory_batch_id) REFERENCES inventory_batches(id),
  CONSTRAINT fk_batch_movements_product FOREIGN KEY (product_id) REFERENCES products(id),
  CONSTRAINT fk_batch_movements_sale_item FOREIGN KEY (source_sale_item_id) REFERENCES sale_items(id),
  CONSTRAINT fk_batch_movements_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sale_inventory_allocations (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  sale_id INT NOT NULL,
  sale_item_id INT NOT NULL,
  product_id INT NOT NULL,
  inventory_batch_id INT NOT NULL,
  quantity INT NOT NULL,
  unit_cost DECIMAL(15,6) NOT NULL,
  total_cost DECIMAL(15,2) NOT NULL,
  allocated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  KEY idx_sale_allocations_sale (sale_id, sale_item_id),
  KEY idx_sale_allocations_batch (inventory_batch_id, sale_item_id),
  CONSTRAINT fk_sale_allocations_sale FOREIGN KEY (sale_id) REFERENCES sales(id),
  CONSTRAINT fk_sale_allocations_item FOREIGN KEY (sale_item_id) REFERENCES sale_items(id),
  CONSTRAINT fk_sale_allocations_product FOREIGN KEY (product_id) REFERENCES products(id),
  CONSTRAINT fk_sale_allocations_batch FOREIGN KEY (inventory_batch_id) REFERENCES inventory_batches(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS supplier_return_credits (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  inventory_batch_id INT NOT NULL,
  purchase_id INT NOT NULL,
  supplier_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL,
  unit_cost DECIMAL(15,6) NOT NULL,
  credit_amount DECIMAL(15,2) NOT NULL,
  reference_number VARCHAR(100),
  reason VARCHAR(255) NOT NULL,
  recorded_by INT,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  KEY idx_supplier_return_credits_supplier_time (supplier_id, created_at, id),
  KEY idx_supplier_return_credits_purchase (purchase_id),
  CONSTRAINT fk_supplier_return_credits_batch FOREIGN KEY (inventory_batch_id) REFERENCES inventory_batches(id),
  CONSTRAINT fk_supplier_return_credits_purchase FOREIGN KEY (purchase_id) REFERENCES purchases(id),
  CONSTRAINT fk_supplier_return_credits_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
  CONSTRAINT fk_supplier_return_credits_product FOREIGN KEY (product_id) REFERENCES products(id),
  CONSTRAINT fk_supplier_return_credits_user FOREIGN KEY (recorded_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO inventory_batches
  (source_type, product_id, purchase_id, purchase_item_id, purchase_date, purchase_timestamp,
   quantity_purchased, remaining_quantity, unit_cost, supplier_id, batch_reference, created_by)
SELECT 'PURCHASE', p.product_id, p.purchase_id, p.id, h.purchase_date,
       COALESCE(h.received_at, CAST(h.purchase_date AS DATETIME)),
       p.received_quantity, 0,
       ROUND(p.unit_cost + CASE
         WHEN totals.item_total > 0
         THEN h.additional_costs * p.total_cost / totals.item_total / p.quantity
         ELSE 0
       END, 6),
       h.supplier_id, CONCAT('LEGACY-PURCHASE-', p.purchase_id, '-', p.id), h.created_by
FROM purchase_items p
JOIN purchases h ON h.id = p.purchase_id
JOIN (
  SELECT purchase_id, SUM(total_cost) AS item_total
  FROM purchase_items
  GROUP BY purchase_id
) totals ON totals.purchase_id = p.purchase_id
WHERE p.received_quantity > 0
  AND NOT EXISTS (
    SELECT 1 FROM inventory_batches b
    WHERE b.batch_reference = CONCAT('LEGACY-PURCHASE-', p.purchase_id, '-', p.id)
  );

INSERT INTO inventory_batches
  (source_type, product_id, purchase_date, purchase_timestamp, quantity_purchased,
   remaining_quantity, unit_cost, batch_reference)
SELECT 'OPENING', i.product_id, DATE(p.created_at), p.created_at,
       i.quantity_on_hand, i.quantity_on_hand,
       CASE WHEN i.quantity_on_hand > 0 THEN ROUND(i.cost_value / i.quantity_on_hand, 6) ELSE 0 END,
       CONCAT('LEGACY-OPENING-', i.product_id)
FROM inventory i
JOIN products p ON p.id = i.product_id
WHERE i.quantity_on_hand > 0
  AND NOT EXISTS (
    SELECT 1 FROM inventory_batches b
    WHERE b.batch_reference = CONCAT('LEGACY-OPENING-', i.product_id)
  );

INSERT INTO inventory_batch_movements
  (inventory_batch_id, product_id, movement_type, quantity_change, unit_cost, total_cost,
   reference_type, reference_id, reference_number, user_id, created_at)
SELECT b.id, i.product_id, 'Opening Balance', i.quantity_on_hand,
       b.unit_cost, i.cost_value, 'migration', i.product_id,
       b.batch_reference, NULL, CURRENT_TIMESTAMP(6)
FROM inventory_batches b
JOIN inventory i ON i.product_id = b.product_id
WHERE b.source_type = 'OPENING'
  AND b.batch_reference = CONCAT('LEGACY-OPENING-', i.product_id)
  AND NOT EXISTS (
    SELECT 1 FROM inventory_batch_movements m
    WHERE m.inventory_batch_id = b.id AND m.movement_type = 'Opening Balance'
  );
