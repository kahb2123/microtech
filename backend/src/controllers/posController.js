const { query } = require("../config/db");
const { saleCreate } = require("./saleController");
const { success, error } = require("../utils/apiResponse");

const toNumber = (v) => (v === null || v === undefined || v === "" ? 0 : Number(v));
const isValidDate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const getBusinessDate = () => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Addis_Ababa",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
};

const posCreateSale = (req, res, next) => {
  if (!req.body.sale_date) {
    req.body.sale_date = getBusinessDate();
  }
  if (!req.body.amount_paid) req.body.amount_paid = 0;
  return saleCreate(req, res, next);
};

const posListMySales = async (req, res, next) => {
  try {
    const staffId = req.user.id;
    const { search, from, to, payment_status, page = 1, limit = 50 } = req.query;
    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const take = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const offset = (currentPage - 1) * take;

    const where = ["s.created_by = ?"];
    const params = [staffId];

    if (search) {
      where.push(`(
        s.sale_number LIKE ?
        OR CONCAT('SAL-', DATE_FORMAT(s.sale_date, '%Y%m%d'), '-', LPAD(s.daily_sale_sequence, 4, '0')) LIKE ?
        OR CONCAT_WS(' ', c.first_name, c.last_name) LIKE ?
        OR c.phone LIKE ?
      )`);
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (from) { where.push("s.created_at >= ?"); params.push(from); }
    if (to) { where.push("s.created_at <= ?"); params.push(to + " 23:59:59"); }
    if (payment_status) { where.push("s.payment_status = ?"); params.push(payment_status); }

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [rows] = await query(
      `SELECT s.*,
              CONCAT('SAL-', DATE_FORMAT(s.sale_date, '%Y%m%d'), '-', LPAD(s.daily_sale_sequence, 4, '0')) AS display_sale_number,
              CONCAT_WS(' ', c.first_name, c.last_name) as customer_name, c.phone as customer_phone,
              CONCAT_WS(' ', u.first_name, u.last_name) as staff_name
       FROM (
         SELECT sale_rows.*,
                ROW_NUMBER() OVER (PARTITION BY sale_date ORDER BY id) AS daily_sale_sequence
         FROM sales sale_rows
       ) s
       LEFT JOIN customers c ON c.id = s.customer_id
       LEFT JOIN users u ON u.id = s.created_by
       ${whereSql}
       ORDER BY s.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, take, offset]
    );
    const [[{ count }]] = await query(
      `SELECT COUNT(*) as count
       FROM (
         SELECT sale_rows.*,
                ROW_NUMBER() OVER (PARTITION BY sale_date ORDER BY id) AS daily_sale_sequence
         FROM sales sale_rows
       ) s
       LEFT JOIN customers c ON c.id = s.customer_id
       LEFT JOIN users u ON u.id = s.created_by
       ${whereSql}`,
      params
    );

    return success(res, {
      data: rows,
      total: Number(count),
      page: currentPage,
      limit: take,
    });
  } catch (err) { next(err); }
};

const posMyDailySales = async (req, res, next) => {
  try {
    const staffId = req.user.id;
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().slice(0, 10);

    const [summary] = await query(
      `SELECT COUNT(*) as sales_count,
              COALESCE(SUM(total_amount),0) as total_sales,
              COALESCE(SUM(amount_paid),0) as total_paid,
              COALESCE(SUM(remaining_balance),0) as total_balance,
              COALESCE(SUM(discount),0) as total_discount,
              COALESCE(SUM(cogs),0) as cogs,
              COALESCE(SUM(total_amount - cogs),0) as gross_profit
       FROM sales
       WHERE created_by = ? AND DATE(created_at) = ?`,
      [staffId, targetDate]
    );

    const [byMethod] = await query(
      `SELECT payment_method,
              COUNT(*) as count,
              COALESCE(SUM(amount_paid),0) as total
       FROM sales
       WHERE created_by = ? AND DATE(created_at) = ? AND amount_paid > 0
       GROUP BY payment_method`,
      [staffId, targetDate]
    );

    return success(res, {
      date: targetDate,
      ...summary[0],
      by_payment_method: byMethod,
    });
  } catch (err) { next(err); }
};

const posMySalesSummary = async (req, res, next) => {
  try {
    const staffId = req.user.id;
    const { range = "week", from, to } = req.query;
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    let startDate;
    let endDate;
    if (from !== undefined || to !== undefined) {
      if (!isValidDate(from) || !isValidDate(to) || from > to) {
        return error(res, "A valid start and end date are required", 400);
      }
      startDate = from;
      endDate = to;
    } else if (range === "day") {
      startDate = today;
      endDate = today;
    } else if (range === "month") {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
      endDate = today;
    } else if (range === "week") {
      startDate = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      endDate = today;
    } else {
      return error(res, "Unsupported sales summary range", 400);
    }

    const [summary] = await query(
      `SELECT COUNT(*) as sales_count,
              COALESCE(SUM(total_amount),0) as total_sales,
              COALESCE(SUM(amount_paid),0) as total_paid,
              COALESCE(SUM(remaining_balance),0) as total_balance,
              COALESCE(SUM(discount),0) as total_discount,
              COALESCE(SUM(cogs),0) as cogs,
              COALESCE(SUM(total_amount - cogs),0) as gross_profit
       FROM sales
       WHERE created_by = ? AND DATE(created_at) >= ? AND DATE(created_at) <= ?`,
      [staffId, startDate, endDate]
    );

    const [daily] = await query(
      `SELECT DATE(created_at) as date,
              COUNT(*) as sales_count,
              COALESCE(SUM(total_amount),0) as total_sales,
              COALESCE(SUM(amount_paid),0) as total_paid,
              COALESCE(SUM(cogs),0) as cogs,
              COALESCE(SUM(total_amount - cogs),0) as gross_profit
       FROM sales
       WHERE created_by = ? AND DATE(created_at) >= ? AND DATE(created_at) <= ?
       GROUP BY DATE(created_at)
       ORDER BY DATE(created_at) DESC`,
      [staffId, startDate, endDate]
    );

    const [byMethod] = await query(
      `SELECT payment_method,
              COUNT(*) as count,
              COALESCE(SUM(amount_paid),0) as total
       FROM sales
       WHERE created_by = ? AND DATE(created_at) >= ? AND DATE(created_at) <= ? AND amount_paid > 0
       GROUP BY payment_method`,
      [staffId, startDate, endDate]
    );

    return success(res, {
      range: from !== undefined || to !== undefined ? "custom" : range,
      start_date: startDate,
      end_date: endDate,
      ...summary[0],
      daily_breakdown: daily,
      by_payment_method: byMethod,
    });
  } catch (err) { next(err); }
};

const posReceiptSale = async (req, res, next) => {
  try {
    const [sales] = await query(
      `SELECT s.*,
              CONCAT('SAL-', DATE_FORMAT(s.sale_date, '%Y%m%d'), '-', LPAD(s.daily_sale_sequence, 4, '0')) AS display_sale_number,
              CONCAT_WS(' ', c.first_name, c.last_name) as customer_name, c.phone as customer_phone,
              u.first_name as staff_first_name, u.last_name as staff_last_name, u.email as staff_email
       FROM (
         SELECT sale_rows.*,
                ROW_NUMBER() OVER (PARTITION BY sale_date ORDER BY id) AS daily_sale_sequence
         FROM sales sale_rows
       ) s
       LEFT JOIN customers c ON c.id = s.customer_id
       LEFT JOIN users u ON u.id = s.created_by
       WHERE (s.id = ? OR s.sale_number = ?
         OR CONCAT('SAL-', DATE_FORMAT(s.sale_date, '%Y%m%d'), '-', LPAD(s.daily_sale_sequence, 4, '0')) = ?)`,
      [req.params.id, req.params.id, req.params.id]
    );
    if (!sales.length) return error(res, "Sale not found", 404);
    const sale = sales[0];

    const [items] = await query(
      `SELECT si.*, COALESCE(NULLIF(p.name, ''), CONCAT_WS(' ', p.brand, p.model)) as name, p.sku
       FROM sale_items si
       LEFT JOIN products p ON p.id = si.product_id
       WHERE si.sale_id = ?`,
      [sale.id]
    );

    return success(res, { sale, items });
  } catch (err) { next(err); }
};

module.exports = {
  posCreateSale,
  posListMySales,
  posMyDailySales,
  posMySalesSummary,
  posReceiptSale,
};
