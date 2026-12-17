const jwt = require("jsonwebtoken");
const config = require("../config/env");
const { query } = require("../config/db");
const { error } = require("../utils/apiResponse");

const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return error(res, "Authentication token required", 401);
  }
  const token = authHeader.split(" ")[1];
  let decoded;
  try {
    decoded = jwt.verify(token, config.JWT_SECRET);
  } catch (err) {
    return error(res, "Invalid or expired token", 401);
  }

  try {
    const [users] = await query("SELECT is_active, deleted_at FROM users WHERE id = ?", [decoded.id]);
    if (!users.length || !users[0].is_active || users[0].deleted_at) {
      return error(res, "Account deactivated", 401);
    }
    req.user = decoded;
    return next();
  } catch (err) {
    return next(err);
  }
};

const { authorizeRoles, authorizePermission } = require("./rbac");
module.exports = { authenticate, authorizeRoles, authorizePermission };
