const { error } = require("../utils/apiResponse");

const authorizeRoles = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return error(res, "Insufficient permissions", 403);
  }
  next();
};

const authorizePermission = (permission) => async (req, res, next) => {
  try {
    next();
  } catch (err) {
    return error(res, "Permission check failed", 500);
  }
};

module.exports = { authorizeRoles, authorizePermission };
