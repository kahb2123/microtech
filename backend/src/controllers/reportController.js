const { query } = require("../config/db");
const { success, error } = require("../utils/apiResponse");
const { getNetCostOfGoodsSold, getCustomerReturnRevenue } = require("../services/financeMetrics");

const salesReport = async (req, res, next) => {
  try {
    const { start_date, end_date } = req.query;
    let whereOrders = "WHERE o.status = 'Completed'";
    let whereSales = "";
    if (start_date && end_date) {
      whereOrders += " AND o.updated_at >= ? AND o.updated_at < DATE_ADD(?, INTERVAL 1 DAY)";
      whereSales = "WHERE s.sale_date >= ? AND s.sale_date < DATE_ADD(?, INTERVAL 1 DAY)";
    }
    const [summaryOrders] = await query(
      `SELECT COUNT(o.id) as count, COALESCE(SUM(o.total_amount),0) as total,
              COALESCE(SUM(o.cogs),0) as cogs
       FROM orders o ${whereOrders} AND o.sales_id IS NULL`,
      start_date && end_date ? [start_date, end_date] : []
    );
    const [summarySales] = await query(
      `SELECT COUNT(s.id) as count, COALESCE(SUM(s.total_amount),0) as total,
              COALESCE(SUM(s.cogs),0) as cogs
       FROM sales s ${whereSales}`,
      start_date && end_date ? [start_date, end_date] : []
    );
    
    const totalCount = Number(summaryOrders[0]?.count || 0) + Number(summarySales[0]?.count || 0);
    const totalRevenue = Number(summaryOrders[0]?.total || 0) +
      Number(summarySales[0]?.total || 0) +
      await getCustomerReturnRevenue(start_date, end_date);
    const totalCogs = await getNetCostOfGoodsSold(start_date, end_date);

    const [items] = await query(`
      SELECT 
        COALESCE(NULLIF(p.name, ''), CONCAT_WS(' ', p.brand, p.model)) as product_name,
        SUM(qi.quantity) as quantity,
        qi.unit_price,
        COALESCE(SUM(qi.total_price), 0) as total_price,
        COALESCE(SUM(qi.total_cost), 0) as cost_of_goods,
        COALESCE(SUM(qi.total_price - qi.total_cost), 0) as gross_profit
      FROM (
        SELECT oi.product_id, oi.quantity, oi.unit_price, oi.total_price, oi.total_cost,
               o.updated_at as report_date
        FROM order_items oi JOIN orders o ON oi.order_id = o.id
        WHERE o.status = 'Completed' AND o.sales_id IS NULL
        UNION ALL
        SELECT si.product_id, si.quantity, si.unit_price, si.total_price, si.total_cost,
               s.sale_date as report_date
        FROM sale_items si JOIN sales s ON si.sale_id = s.id
        UNION ALL
        SELECT si.product_id, -m.quantity_change as quantity, si.unit_price,
               -(si.unit_price * m.quantity_change) as total_price, -m.total_cost as total_cost,
               m.created_at as report_date
        FROM inventory_batch_movements m
        JOIN sale_items si ON si.id = m.source_sale_item_id
        WHERE m.movement_type = 'Customer Return'
      ) qi
      JOIN products p ON qi.product_id = p.id
      ${start_date && end_date ? "WHERE qi.report_date >= ? AND qi.report_date < DATE_ADD(?, INTERVAL 1 DAY)" : ""}
      GROUP BY p.id, product_name, qi.unit_price
      ORDER BY product_name ASC
    `, start_date && end_date ? [start_date, end_date] : []);

    return success(res, {
      summary: {
        total_sell_product: totalCount,
        total_price: totalRevenue,
        total_cogs: totalCogs,
        gross_profit: totalRevenue - totalCogs,
      },
      items: items
    });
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
    const hasRange = Boolean(start_date && end_date);
    const incomeWhere = hasRange ? "WHERE income_date BETWEEN ? AND ?" : "";
    const expenseWhere = hasRange ? "WHERE expense_date BETWEEN ? AND ?" : "";
    const params = hasRange ? [start_date, end_date] : [];
    const [income] = await query(
      `SELECT COALESCE(SUM(amount),0) as total FROM income_records ${incomeWhere}`,
      params
    );
    const cogs = await getNetCostOfGoodsSold(start_date, end_date);
    const [exp] = await query(
      `SELECT COALESCE(SUM(amount),0) as total FROM expenses ${expenseWhere}`,
      params
    );
    const grossProfit = parseFloat(income[0].total) - cogs;
    const netProfit = grossProfit - parseFloat(exp[0].total);
    return success(res, { income: parseFloat(income[0].total), cogs, gross_profit: grossProfit, expenses: parseFloat(exp[0].total), net_profit: netProfit });
  } catch (err) { next(err); }
};

module.exports = { salesReport, inventoryReport, expensesReport, profitLossReport };
