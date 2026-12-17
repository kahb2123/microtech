const { query } = require("../config/db");
const { success, error } = require("../utils/apiResponse");

const contactList = async (req, res, next) => {
  try {
    const [rows] = await query("SELECT * FROM contact_messages ORDER BY created_at DESC");
    return success(res, rows);
  } catch (err) { next(err); }
};

const contactCreate = async (req, res, next) => {
  try {
    const { name, phone, email, subject, message } = req.body;
    if (!name || !phone || !subject || !message) return error(res, "All required fields must be filled", 400);
    const [result] = await query("INSERT INTO contact_messages (name, phone, email, subject, message) VALUES (?,?,?,?,?)",
      [name, phone, email, subject, message]);
    return success(res, { id: result.insertId }, "Message sent", 201);
  } catch (err) { next(err); }
};

const contactUpdateStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    await query("UPDATE contact_messages SET status = ? WHERE id = ?", [status, req.params.id]);
    return success(res, null, "Updated");
  } catch (err) { next(err); }
};

module.exports = { contactList, contactCreate, contactUpdateStatus };
