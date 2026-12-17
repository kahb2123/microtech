const { query } = require("../config/db");
const { success, error } = require("../utils/apiResponse");

const auditLogList = async (req, res, next) => {
  try {
    const [rows] = await query("SELECT al.*, u.name as user_name FROM audit_logs al LEFT JOIN users u ON al.user_id = u.id ORDER BY al.created_at DESC LIMIT 200");
    return success(res, rows);
  } catch (err) { next(err); }
};

module.exports = { auditLogList };
