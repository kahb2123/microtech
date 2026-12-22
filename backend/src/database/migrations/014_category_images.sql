-- Migration 014: Add category image uploads

ALTER TABLE categories ADD COLUMN image_url VARCHAR(500) NULL AFTER slug;
