const { query } = require("../config/db");
const { success, error } = require("../utils/apiResponse");

const notificationList = async (req, res, next) => {
  try {
    const [rows] = await query("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 100", [req.user.id]);
    return success(res, rows);
  } catch (err) { next(err); }
};

const notificationMarkRead = async (req, res, next) => {
  try {
    await query("UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
    return success(res, null, "Marked read");
  } catch (err) { next(err); }
};

module.exports = { notificationList, notificationMarkRead };
