const { query } = require("../config/db");
const { success, error } = require("../utils/apiResponse");

const customerList = async (req, res, next) => {
  try {
    const { search } = req.query;
    let sql = "SELECT * FROM customers";
    let params = [];
    if (search) { sql += " WHERE first_name LIKE ? OR last_name LIKE ? OR phone LIKE ?"; params = [`%${search}%`,`%${search}%`,`%${search}%`]; }
    sql += " ORDER BY created_at DESC";
    const [rows] = await query(sql, params);
    return success(res, rows);
  } catch (err) { next(err); }
};

const customerGet = async (req, res, next) => {
  try {
    const [customers] = await query("SELECT * FROM customers WHERE id = ? OR phone = ?", [req.params.id, req.params.id]);
    if (!customers.length) return error(res, "Customer not found", 404);
    const customer = customers[0];
    const [orders] = await query("SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC", [customer.id]);
    return success(res, { ...customer, orders });
  } catch (err) { next(err); }
};

const customerCreate = async (req, res, next) => {
  try {
    const { first_name, last_name, phone, email, address, city, notes } = req.body;
    const firstName = String(first_name || "").trim();
    const lastName = String(last_name || "").trim();
    const customerPhone = String(phone || "").trim();
    if (!firstName || !lastName || !customerPhone) {
      return error(res, "First name, last name, and phone are required", 400);
    }
    const [result] = await query("INSERT INTO customers (first_name, last_name, phone, email, address, city, notes) VALUES (?,?,?,?,?,?,?)",
      [firstName, lastName, customerPhone, email || null, address || null, city || null, notes || null]);
    return success(res, { id: result.insertId }, "Customer created", 201);
  } catch (err) { next(err); }
};

const customerUpdate = async (req, res, next) => {
  try {
    const fields = {};
    for (const f of ["first_name","last_name","phone","email","address","city","notes"]) {
      if (req.body[f] !== undefined) {
        fields[f] = ["first_name", "last_name", "phone"].includes(f)
          ? String(req.body[f] || "").trim()
          : String(req.body[f] || "").trim() || null;
        if (["first_name", "last_name", "phone"].includes(f) && !fields[f]) {
          return error(res, `${f.replace("_", " ")} is required`, 400);
        }
      }
    }
    if (Object.keys(fields).length) {
      const set = Object.keys(fields).map(k=>`${k}=?`).join(", ");
      await query(`UPDATE customers SET ${set} WHERE id = ?`, [...Object.values(fields), req.params.id]);
    }
    return success(res, null, "Customer updated");
  } catch (err) { next(err); }
};

module.exports = { customerList, customerGet, customerCreate, customerUpdate };
