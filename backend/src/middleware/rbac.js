const { error } = require("../utils/apiResponse");
const { query } = require("../config/db");

const authorizeRoles = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return error(res, "Insufficient permissions", 403);
  }
  next();
};

const authorizePermission = (permission) => async (req, res, next) => {
  try {
    if (!req.user) return error(res, "Authentication required", 401);
    const [rows] = await query(
      `SELECT 1
       FROM role_permissions rp
       JOIN permissions p ON p.id = rp.permission_id
       WHERE rp.role_id = ? AND p.name = ?
       LIMIT 1`,
      [req.user.role_id, permission]
    );
    if (!rows.length) return error(res, "Insufficient permissions", 403);
    return next();
  } catch (err) {
    return error(res, "Permission check failed", 500);
  }
};

module.exports = { authorizeRoles, authorizePermission };
