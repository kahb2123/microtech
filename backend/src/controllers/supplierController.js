const { query } = require("../config/db");
const { success, error } = require("../utils/apiResponse");

const supplierList = async (req, res, next) => {
  try {
    const [rows] = await query("SELECT * FROM suppliers ORDER BY name ASC");
    return success(res, rows);
  } catch (err) { next(err); }
};

const supplierCreate = async (req, res, next) => {
  try {
    const { name, contact_person, phone, email, address, notes } = req.body;
    const [result] = await query("INSERT INTO suppliers (name, contact_person, phone, email, address, notes) VALUES (?,?,?,?,?,?)",
      [name, contact_person, phone, email, address, notes]);
    return success(res, { id: result.insertId }, "Supplier created", 201);
  } catch (err) { next(err); }
};

const supplierUpdate = async (req, res, next) => {
  try {
    const fields = {};
    for (const f of ["name","contact_person","phone","email","address","notes","is_active","outstanding_balance"]) {
      if (req.body[f] !== undefined) fields[f] = req.body[f];
    }
    if (Object.keys(fields).length) {
      const set = Object.keys(fields).map(k=>`${k}=?`).join(", ");
      await query(`UPDATE suppliers SET ${set} WHERE id = ?`, [...Object.values(fields), req.params.id]);
    }
    return success(res, null, "Supplier updated");
  } catch (err) { next(err); }
};

module.exports = { supplierList, supplierCreate, supplierUpdate };
