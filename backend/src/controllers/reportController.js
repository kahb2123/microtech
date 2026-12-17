const { query } = require("../config/db");
const { success, error } = require("../utils/apiResponse");

const salesReport = async (req, res, next) => {
  try {
    const { start_date, end_date } = req.query;
    let where = ""; let params = [];
    if (start_date && end_date) { where = "WHERE created_at BETWEEN ? AND ?"; params = [start_date, end_date]; }
    const [summary] = await query(`SELECT COUNT(*) as count, COALESCE(SUM(total_amount),0) as total FROM orders ${where}`, params);
    const [byDate] = await query(`SELECT DATE(created_at) as date, COUNT(*) as count, COALESCE(SUM(total_amount),0) as total FROM orders ${where} GROUP BY DATE(created_at) ORDER BY date`, params);
    const [byStatus] = await query(`SELECT status, COUNT(*) as count, COALESCE(SUM(total_amount),0) as total FROM orders ${where} GROUP BY status`, params);
    return success(res, { summary: summary[0], by_date: byDate, by_status: byStatus });
  } catch (err) { next(err); }
};

const inventoryReport = async (req, res, next) => {
  try {
    const [summary] = await query(`
      SELECT COUNT(*) as total_products,
             COALESCE(SUM(i.quantity_on_hand),0) as total_stock,
             COALESCE(SUM(i.quantity_reserved),0) as total_reserved,
             COALESCE(SUM(GREATEST(i.quantity_on_hand - i.quantity_reserved, 0)),0) as available_stock,
             COALESCE(SUM(i.cost_value),0) as total_cost_value,
             COALESCE(SUM(i.quantity_on_hand * p.selling_price),0) as total_selling_value
      FROM products p
      JOIN inventory i ON i.product_id = p.id`);
    const [low] = await query(
      `SELECT p.id as product_id,
              COALESCE(NULLIF(p.name, ''), CONCAT_WS(' ', p.brand, p.model)) as name,
              p.sku, i.quantity_on_hand, i.quantity_reserved,
              GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) as available_quantity,
              i.min_stock_level
       FROM products p JOIN inventory i ON i.product_id = p.id
       WHERE GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) > 0
         AND GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) <= i.min_stock_level
       ORDER BY available_quantity ASC`);
    const [out] = await query(
      `SELECT p.id as product_id,
              COALESCE(NULLIF(p.name, ''), CONCAT_WS(' ', p.brand, p.model)) as name,
              p.sku, i.quantity_on_hand, i.quantity_reserved,
              GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) as available_quantity
       FROM products p JOIN inventory i ON i.product_id = p.id
       WHERE GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) = 0
       ORDER BY p.name ASC`
    );
    return success(res, { summary: summary[0], low_stock: low, out_of_stock: out });
  } catch (err) { next(err); }
};

const expensesReport = async (req, res, next) => {
  try {
    const { start_date, end_date } = req.query;
    let where = ""; let params = [];
    if (start_date && end_date) { where = "WHERE expense_date BETWEEN ? AND ?"; params = [start_date, end_date]; }
    const [summary] = await query(`SELECT COALESCE(SUM(amount),0) as total FROM expenses ${where}`, params);
    const [byCat] = await query(`SELECT ec.name as category, COALESCE(SUM(e.amount),0) as total FROM expenses e LEFT JOIN expense_categories ec ON e.expense_category_id=ec.id ${where} GROUP BY ec.name ORDER BY total DESC`, params);
    return success(res, { summary: summary[0], by_category: byCat });
  } catch (err) { next(err); }
};

const profitLossReport = async (req, res, next) => {
  try {
    const { start_date, end_date } = req.query;
    let where = ""; let params = [];
    if (start_date && end_date) { where = "WHERE sale_date BETWEEN ? AND ?"; params = [start_date, end_date]; }
    const [income] = await query("SELECT COALESCE(SUM(amount),0) as total FROM income_records WHERE category='Product Sales' " + (start_date && end_date ? "AND income_date BETWEEN ? AND ?" : ""), start_date && end_date ? [start_date, end_date] : []);
    const [cogs] = await query(`SELECT COALESCE(SUM(cogs),0) as total FROM sales ${where}`, params);
    const [exp] = await query(`SELECT COALESCE(SUM(amount),0) as total FROM expenses ${where.replace("sale_date","expense_date")}`, params);
    const grossProfit = parseFloat(income[0].total) - parseFloat(cogs[0].total);
    const netProfit = grossProfit - parseFloat(exp[0].total);
    return success(res, { income: parseFloat(income[0].total), cogs: parseFloat(cogs[0].total), gross_profit: grossProfit, expenses: parseFloat(exp[0].total), net_profit: netProfit });
  } catch (err) { next(err); }
};

module.exports = { salesReport, inventoryReport, expensesReport, profitLossReport };
