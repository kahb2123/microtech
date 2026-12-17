const { query } = require("../config/db");
const { success, error } = require("../utils/apiResponse");

const serviceRequestList = async (req, res, next) => {
  try {
    const [rows] = await query("SELECT sr.*, u.name as assigned_name FROM service_requests sr LEFT JOIN users u ON sr.assigned_to = u.id ORDER BY sr.created_at DESC");
    return success(res, rows);
  } catch (err) { next(err); }
};

const serviceRequestCreate = async (req, res, next) => {
  try {
    const { customer_id, customer_name, customer_phone, service_type, description, priority } = req.body;
    const [result] = await query("INSERT INTO service_requests (customer_id, customer_name, customer_phone, service_type, description, priority) VALUES (?,?,?,?,?,?)",
      [customer_id, customer_name, customer_phone, service_type, description, priority]);
    return success(res, { id: result.insertId }, "Service request created", 201);
  } catch (err) { next(err); }
};

const serviceRequestUpdate = async (req, res, next) => {
  try {
    const { status, assigned_to, notes } = req.body;
    await query("UPDATE service_requests SET status = ?, assigned_to = ?, notes = ? WHERE id = ?", [status, assigned_to, notes, req.params.id]);
    return success(res, null, "Updated");
  } catch (err) { next(err); }
};

module.exports = { serviceRequestList, serviceRequestCreate, serviceRequestUpdate };
