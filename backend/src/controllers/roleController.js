const { query } = require("../config/db");
const { success, error } = require("../utils/apiResponse");

const roleList = async (req, res, next) => {
  try {
    const [rows] = await query("SELECT * FROM roles ORDER BY name ASC");
    return success(res, rows);
  } catch (err) { next(err); }
};

const rolePermissions = async (req, res, next) => {
  try {
    const [perms] = await query(`SELECT p.id, p.name, p.description, p.module, rp.role_id IS NOT NULL as assigned
      FROM permissions p LEFT JOIN role_permissions rp ON p.id = rp.permission_id AND rp.role_id = ?
      ORDER BY p.module, p.name`, [req.params.id]);
    return success(res, perms);
  } catch (err) { next(err); }
};

const roleUpdatePermissions = async (req, res, next) => {
  try {
    const { permission_ids } = req.body;
    await query("DELETE FROM role_permissions WHERE role_id = ?", [req.params.id]);
    if (Array.isArray(permission_ids)) {
      for (const pid of permission_ids) {
        await query("INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)", [req.params.id, pid]);
      }
    }
    return success(res, null, "Permissions updated");
  } catch (err) { next(err); }
};

module.exports = { roleList, rolePermissions, roleUpdatePermissions };
