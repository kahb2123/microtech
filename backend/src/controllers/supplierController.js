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
    const normalizedName = String(name || "").trim();
    if (!normalizedName) return error(res, "Supplier name is required", 400);
    const [result] = await query("INSERT INTO suppliers (name, contact_person, phone, email, address, notes) VALUES (?,?,?,?,?,?)",
      [normalizedName, contact_person || null, phone || null, email || null, address || null, notes || null]);
    return success(res, { id: result.insertId }, "Supplier created", 201);
  } catch (err) { next(err); }
};

const supplierUpdate = async (req, res, next) => {
  try {
    const fields = {};
    for (const f of ["name","contact_person","phone","email","address","notes","is_active"]) {
      if (req.body[f] !== undefined) {
        fields[f] = f === "name"
          ? String(req.body[f] || "").trim()
          : f === "is_active"
            ? req.body[f] === true || req.body[f] === 1 || req.body[f] === "1" || req.body[f] === "true" ? 1 : 0
            : req.body[f] || null;
      }
    }
    if (fields.name !== undefined && !fields.name) return error(res, "Supplier name is required", 400);
    if (Object.keys(fields).length) {
      const set = Object.keys(fields).map(k=>`${k}=?`).join(", ");
      await query(`UPDATE suppliers SET ${set} WHERE id = ?`, [...Object.values(fields), req.params.id]);
    }
    return success(res, null, "Supplier updated");
  } catch (err) { next(err); }
};

const supplierDelete = async (req, res, next) => {
  try {
    const supplierId = Number(req.params.id);
    if (!Number.isSafeInteger(supplierId) || supplierId <= 0) {
      return error(res, "Invalid supplier ID", 400);
    }
    const [[{ reference_count }]] = await query(
      `SELECT
         (SELECT COUNT(*) FROM products WHERE supplier_id = ?) +
         (SELECT COUNT(*) FROM purchases WHERE supplier_id = ?) +
         (SELECT COUNT(*) FROM supplier_payments WHERE supplier_id = ?) +
         (SELECT COUNT(*) FROM payments WHERE supplier_id = ?) +
         (SELECT COUNT(*) FROM inventory_batches WHERE supplier_id = ?) +
         (SELECT COUNT(*) FROM supplier_return_credits WHERE supplier_id = ?) +
         (SELECT COUNT(*) FROM accounts_payable WHERE supplier_id = ?) AS reference_count`,
      Array(7).fill(supplierId)
    );
    if (Number(reference_count) > 0) {
      return error(res, "Supplier has linked records and cannot be deleted. Edit the supplier and mark it inactive instead.", 409);
    }
    const [result] = await query("DELETE FROM suppliers WHERE id = ?", [supplierId]);
    if (!result.affectedRows) return error(res, "Supplier not found", 404);
    return success(res, null, "Supplier deleted");
  } catch (err) {
    if (err.code === "ER_ROW_IS_REFERENCED_2" || err.code === "ER_ROW_IS_REFERENCED") {
      return error(res, "Supplier has linked records and cannot be deleted. Edit the supplier and mark it inactive instead.", 409);
    }
    return next(err);
  }
};

module.exports = { supplierList, supplierCreate, supplierUpdate, supplierDelete };
