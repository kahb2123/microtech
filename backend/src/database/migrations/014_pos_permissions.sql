-- Migration 014: POS permissions
-- Insert POS-specific permissions if not present
INSERT IGNORE INTO permissions (name, description, module) VALUES
('pos_sale', 'Create point-of-sale transactions', 'pos'),
('pos_discount', 'Apply discounts on POS sales', 'pos'),
('view_own_sales', 'View own sales history and summaries', 'pos');

-- Grant POS permissions to sales-capable roles
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.name IN ('Super Admin','Administrator','Sales Manager','Inventory Manager')
AND p.name IN ('pos_sale','pos_discount','view_own_sales');
