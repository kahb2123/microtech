-- Migration 008: Preserve historical references when staff accounts are removed

ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP NULL DEFAULT NULL;
