INSERT INTO stock_reservations (product_id, order_id, quantity, status)
SELECT oi.product_id, o.id, SUM(oi.quantity), 'Active'
FROM orders o
JOIN order_items oi ON oi.order_id = o.id
WHERE o.status IN ('Confirmed', 'Processing', 'Ready for Pickup', 'Out for Delivery')
  AND NOT EXISTS (
    SELECT 1
    FROM stock_reservations existing
    WHERE existing.order_id = o.id AND existing.status = 'Active'
  )
GROUP BY oi.product_id, o.id;

UPDATE inventory i
LEFT JOIN (
  SELECT product_id, SUM(quantity) AS reserved_quantity
  FROM stock_reservations
  WHERE status = 'Active'
  GROUP BY product_id
) reservations ON reservations.product_id = i.product_id
SET i.quantity_reserved = COALESCE(reservations.reserved_quantity, 0);

INSERT INTO inventory_movements
  (product_id, movement_type, quantity, previous_quantity, new_quantity, reason,
   reference_type, reference_id, reference_number, user_id)
SELECT r.product_id, 'Reserved', r.quantity, i.quantity_on_hand, i.quantity_on_hand,
       'Legacy active order reservation backfill', 'order', o.id, o.order_number, NULL
FROM stock_reservations r
JOIN orders o ON o.id = r.order_id
JOIN inventory i ON i.product_id = r.product_id
WHERE r.status = 'Active'
  AND o.status IN ('Confirmed', 'Processing', 'Ready for Pickup', 'Out for Delivery')
  AND NOT EXISTS (
    SELECT 1
    FROM inventory_movements existing
    WHERE existing.product_id = r.product_id
      AND existing.reference_type = 'order'
      AND existing.reference_id = o.id
      AND existing.movement_type = 'Reserved'
      AND existing.reason = 'Legacy active order reservation backfill'
  );
