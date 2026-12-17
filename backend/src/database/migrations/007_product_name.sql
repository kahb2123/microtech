-- Migration 007: Add name column to products

SET time_zone = "+03:00";

ALTER TABLE products ADD COLUMN IF NOT EXISTS name VARCHAR(200) NOT NULL DEFAULT '' AFTER sku;

CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
