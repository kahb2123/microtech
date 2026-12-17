UPDATE products
SET name = CONCAT_WS(' ', brand, model)
WHERE name IS NULL OR TRIM(name) = '';
