const { query } = require("../config/db");
const { hashPassword } = require("../utils/password");
const { success, error } = require("../utils/apiResponse");

const toDatabaseBoolean = (value) => value === true || value === 1 || value === "1" || value === "true" ? 1 : 0;

const userList = async (req, res, next) => {
  try {
    const [rows] = await query("SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.role_id, u.is_active, u.last_login_at, u.created_at, r.name as role_name FROM users u LEFT JOIN roles r ON u.role_id = r.id WHERE u.deleted_at IS NULL ORDER BY u.created_at DESC");
    return success(res, rows);
  } catch (err) { next(err); }
};

const userCreate = async (req, res, next) => {
  try {
    const { role_id, first_name, last_name, email, phone, password, address, is_active } = req.body;
    if (!password) return error(res, "Password required", 400);
    const hash = await hashPassword(password);
    const activeStatus = is_active === undefined ? 1 : toDatabaseBoolean(is_active);
    const [result] = await query("INSERT INTO users (role_id, first_name, last_name, email, phone, password_hash, address, is_active) VALUES (?,?,?,?,?,?,?,?)",
      [role_id, first_name, last_name, email, phone, hash, address, activeStatus]);
    return success(res, { id: result.insertId }, "User created", 201);
  } catch (err) { next(err); }
};

const userUpdate = async (req, res, next) => {
  try {
    const [existing] = await query("SELECT id FROM users WHERE id = ? AND deleted_at IS NULL", [req.params.id]);
    if (!existing.length) return error(res, "Staff member not found", 404);

    const fields = {};
    for (const f of ["role_id","first_name","last_name","email","phone","address","is_active"]) {
      if (req.body[f] !== undefined) fields[f] = f === "is_active" ? toDatabaseBoolean(req.body[f]) : req.body[f];
    }
    if (req.body.password) fields.password_hash = await hashPassword(req.body.password);
    if (Object.keys(fields).length) {
      const set = Object.keys(fields).map(k=>`${k}=?`).join(", ");
      await query(`UPDATE users SET ${set} WHERE id = ?`, [...Object.values(fields), req.params.id]);
    }
    return success(res, null, "User updated");
  } catch (err) { next(err); }
};

const userDelete = async (req, res, next) => {
  try {
    const userId = Number(req.params.id);
    if (userId === Number(req.user.id)) return error(res, "You cannot delete your own account", 400);

    const [rows] = await query("SELECT id FROM users WHERE id = ? AND deleted_at IS NULL", [userId]);
    if (!rows.length) return error(res, "Staff member not found", 404);

    await query("UPDATE users SET is_active = 0, deleted_at = CURRENT_TIMESTAMP WHERE id = ?", [userId]);

    return success(res, null, "Staff member removed; historical records preserved");
  } catch (err) { next(err); }
};

module.exports = { userList, userCreate, userUpdate, userDelete };
