const { query } = require("../config/db");
const { success, error } = require("../utils/apiResponse");

const toSqlDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const parseDateRange = (req) => {
  let { startDate, endDate, range } = req.query;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (range === "today") {
    startDate = toSqlDate(today);
    endDate = startDate;
  } else if (range === "yesterday") {
    const y = new Date(today);
    y.setDate(y.getDate() - 1);
    startDate = toSqlDate(y);
    endDate = startDate;
  } else if (range === "last7") {
    const d7 = new Date(today);
    d7.setDate(d7.getDate() - 6);
    startDate = toSqlDate(d7);
    endDate = toSqlDate(today);
  } else if (range === "last30") {
    const d30 = new Date(today);
    d30.setDate(d30.getDate() - 29);
    startDate = toSqlDate(d30);
    endDate = toSqlDate(today);
  } else if (range === "last12weeks") {
    const d12weeks = new Date(today);
    d12weeks.setDate(d12weeks.getDate() - 83);
    startDate = toSqlDate(d12weeks);
    endDate = toSqlDate(today);
  } else if (range === "last12months") {
    startDate = toSqlDate(new Date(today.getFullYear(), today.getMonth() - 11, 1));
    endDate = toSqlDate(today);
  } else if (range === "last5years") {
    startDate = toSqlDate(new Date(today.getFullYear() - 4, 0, 1));
    endDate = toSqlDate(today);
  } else if (range === "thisMonth") {
    startDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-01`;
    endDate = toSqlDate(today);
  } else if (range === "lastMonth") {
    const lm = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const lastDay = new Date(today.getFullYear(), today.getMonth(), 0);
    startDate = `${lm.getFullYear()}-${String(lm.getMonth() + 1).padStart(2, "0")}-01`;
    endDate = toSqlDate(lastDay);
  } else if (range === "thisYear") {
    startDate = `${today.getFullYear()}-01-01`;
    endDate = toSqlDate(today);
  } else if (startDate && endDate) {
    // custom range
  } else {
    // default: last 30 days
    const d30 = new Date(today);
    d30.setDate(d30.getDate() - 29);
    startDate = toSqlDate(d30);
    endDate = toSqlDate(today);
  }

  return { startDate, endDate };
};

const whereDate = (col, startDate, endDate) => {
  return `${col} BETWEEN ? AND ?`;
};

const dashboardOverview = async (req, res, next) => {
  try {
    const { startDate, endDate } = parseDateRange(req);
    const params = [startDate, endDate];

    const [totalSalesRes] = await query(
      `SELECT COALESCE(SUM(total_amount),0) as total, COUNT(*) as count FROM sales WHERE ${whereDate("sale_date", startDate, endDate)}`,
      params
    );
    const [revenueRes] = await query(
      `SELECT COALESCE(SUM(amount_paid),0) as total, COUNT(CASE WHEN amount_paid > 0 THEN 1 END) as count FROM sales WHERE ${whereDate("sale_date", startDate, endDate)}`,
      params
    );
    const [cogsRes] = await query(
      `SELECT COALESCE(SUM(cogs),0) as total FROM sales WHERE ${whereDate("sale_date", startDate, endDate)}`,
      params
    );
    const [expRes] = await query(
      `SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE expense_date BETWEEN ? AND ?`,
      params
    );

    const totalSales = parseFloat(totalSalesRes[0].total) || 0;
    const salesCount = parseInt(totalSalesRes[0].count) || 0;
    const revenueReceived = parseFloat(revenueRes[0].total) || 0;
    const paymentCount = parseInt(revenueRes[0].count) || 0;
    const cogs = parseFloat(cogsRes[0].total) || 0;
    const expenses = parseFloat(expRes[0].total) || 0;

    const grossProfit = totalSales - cogs;
    const netProfit = grossProfit - expenses;
    const profitMargin = totalSales > 0 ? (netProfit / totalSales) * 100 : 0;

    const [productsRes] = await query("SELECT COUNT(*) as cnt FROM products WHERE is_active = 1");
    const [stockRes] = await query(
      `SELECT COALESCE(SUM(GREATEST(i.quantity_on_hand - i.quantity_reserved, 0)),0) as qty
       FROM products p JOIN inventory i ON i.product_id = p.id
       WHERE p.is_active = 1`
    );
    const [lowStockRes] = await query(
      `SELECT COUNT(*) as cnt
       FROM products p JOIN inventory i ON i.product_id = p.id
       WHERE p.is_active = 1
         AND GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) > 0
         AND GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) <= i.min_stock_level`
    );
    const [pendingOrdersRes] = await query(
      `SELECT COALESCE(SUM(total_amount),0) as total, COUNT(*) as cnt FROM orders WHERE status IN ('Pending','Confirmed','Processing','Ready for Pickup','Out for Delivery') AND ${whereDate("created_at", startDate, endDate)}`,
      params
    );
    const [customersRes] = await query("SELECT COUNT(*) as cnt FROM customers");
    const [newCustomersRes] = await query(
      `SELECT COUNT(*) as cnt FROM customers WHERE created_at BETWEEN ? AND ?`,
      params
    );

    return success(res, {
      period: { startDate, endDate },
      total_sales: totalSales,
      sales_count: salesCount,
      total_revenue: revenueReceived,
      payment_count: paymentCount,
      cogs: cogs,
      gross_profit: grossProfit,
      operating_expenses: expenses,
      net_profit: netProfit,
      profit_margin: parseFloat(profitMargin.toFixed(2)),
      total_products: parseInt(productsRes[0].cnt) || 0,
      total_stock: parseInt(stockRes[0].qty) || 0,
      low_stock_count: parseInt(lowStockRes[0].cnt) || 0,
      pending_orders: parseInt(pendingOrdersRes[0].cnt) || 0,
      pending_order_value: parseFloat(pendingOrdersRes[0].total) || 0,
      total_customers: parseInt(customersRes[0].cnt) || 0,
      new_customers: parseInt(newCustomersRes[0].cnt) || 0,
    });
  } catch (err) { next(err); }
};

const dashboardSalesPerformance = async (req, res, next) => {
  try {
    const { startDate, endDate } = parseDateRange(req);
    const params = [startDate, endDate];
    const view = ["daily", "weekly", "monthly", "yearly"].includes(req.query.view) ? req.query.view : "daily";
    const dateBuckets = {
      daily: "DATE_FORMAT(sale_date, '%Y-%m-%d')",
      weekly: "DATE_FORMAT(DATE_SUB(sale_date, INTERVAL WEEKDAY(sale_date) DAY), '%Y-%m-%d')",
      monthly: "DATE_FORMAT(sale_date, '%Y-%m')",
      yearly: "DATE_FORMAT(sale_date, '%Y')",
    };

    const [rows] = await query(
      `SELECT ${dateBuckets[view]} as date,
              COALESCE(SUM(total_amount),0) as sales,
              COALESCE(SUM(amount_paid),0) as revenue,
              COALESCE(SUM(total_amount - cogs),0) as profit
       FROM sales
       WHERE sale_date BETWEEN ? AND ?
       GROUP BY date
       ORDER BY date ASC`,
      params
    );

    return success(res, rows);
  } catch (err) { next(err); }
};

const dashboardSalesByCategory = async (req, res, next) => {
  try {
    const { startDate, endDate } = parseDateRange(req);
    const params = [startDate, endDate];

    const [rows] = await query(
      `SELECT c.name as category,
              COALESCE(SUM(si.total_price),0) as total_sales,
              COALESCE(SUM(si.quantity),0) as units_sold
       FROM sale_items si
       JOIN sales s ON si.sale_id = s.id
       JOIN products p ON si.product_id = p.id
       JOIN categories c ON p.category_id = c.id
       WHERE s.sale_date BETWEEN ? AND ?
       GROUP BY c.id, c.name
       ORDER BY total_sales DESC`,
      params
    );

    return success(res, rows);
  } catch (err) { next(err); }
};

const dashboardRevenueExpenses = async (req, res, next) => {
  try {
    const { startDate, endDate } = parseDateRange(req);
    const params = [startDate, endDate];

    const [rev] = await query(
      `SELECT COALESCE(SUM(amount),0) as total FROM income_records WHERE income_date BETWEEN ? AND ?`,
      params
    );
    const [cogs] = await query(
      `SELECT COALESCE(SUM(cogs),0) as total FROM sales WHERE sale_date BETWEEN ? AND ?`,
      params
    );
    const [exp] = await query(
      `SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE expense_date BETWEEN ? AND ?`,
      params
    );

    const revenue = parseFloat(rev[0].total) || 0;
    const costOfGoods = parseFloat(cogs[0].total) || 0;
    const operatingExpenses = parseFloat(exp[0].total) || 0;
    const netProfit = revenue - costOfGoods - operatingExpenses;

    return success(res, [{
      name: "Revenue", value: revenue,
    }, {
      name: "COGS", value: costOfGoods,
    }, {
      name: "Expenses", value: operatingExpenses,
    }, {
      name: "Net Profit", value: netProfit,
    }]);
  } catch (err) { next(err); }
};

const dashboardTopProducts = async (req, res, next) => {
  try {
    const { startDate, endDate } = parseDateRange(req);
    const params = [startDate, endDate];

    const [rows] = await query(
      `SELECT p.id as product_id, p.sku, p.brand, p.model,
              COALESCE(NULLIF(TRIM(p.name), ''), NULLIF(TRIM(CONCAT_WS(' ', p.brand, p.model)), ''), p.sku) as product_name,
              COALESCE(SUM(si.quantity),0) as units_sold,
              COALESCE(SUM(si.total_price),0) as total_sales
       FROM sale_items si
       JOIN sales s ON si.sale_id = s.id
       JOIN products p ON si.product_id = p.id
       WHERE s.sale_date BETWEEN ? AND ?
       GROUP BY p.id, p.name, p.sku, p.brand, p.model
       ORDER BY units_sold DESC
       LIMIT 10`,
      params
    );

    return success(res, rows);
  } catch (err) { next(err); }
};

const dashboardOrderStatus = async (req, res, next) => {
  try {
    const { startDate, endDate } = parseDateRange(req);
    const params = [startDate, endDate];

    const [rows] = await query(
      `SELECT payment_status as status, COUNT(*) as count FROM sales WHERE ${whereDate("sale_date", startDate, endDate)} GROUP BY payment_status`,
      params
    );

    return success(res, rows);
  } catch (err) { next(err); }
};

const dashboardInventoryOverview = async (req, res, next) => {
  try {
    const [inStock] = await query(
      `SELECT COUNT(*) as cnt FROM products p JOIN inventory i ON i.product_id = p.id
       WHERE p.is_active = 1 AND GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) > i.min_stock_level`
    );
    const [lowStock] = await query(
      `SELECT COUNT(*) as cnt FROM products p JOIN inventory i ON i.product_id = p.id
       WHERE p.is_active = 1
         AND GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) > 0
         AND GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) <= i.min_stock_level`
    );
    const [outOfStock] = await query(
      `SELECT COUNT(*) as cnt FROM products p JOIN inventory i ON i.product_id = p.id
       WHERE p.is_active = 1 AND GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) = 0`
    );
    const [totalValue] = await query(
      `SELECT COALESCE(SUM(i.cost_value),0) as total
       FROM products p JOIN inventory i ON i.product_id = p.id
       WHERE p.is_active = 1`
    );

    return success(res, [{
      name: "In Stock", value: parseInt(inStock[0].cnt) || 0,
    }, {
      name: "Low Stock", value: parseInt(lowStock[0].cnt) || 0,
    }, {
      name: "Out of Stock", value: parseInt(outOfStock[0].cnt) || 0,
    }, {
      name: "Inventory Value", value: parseFloat(totalValue[0].total) || 0,
    }]);
  } catch (err) { next(err); }
};

const dashboardRecentOrders = async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;
    const [rows] = await query(
      `SELECT o.id, o.order_number, o.customer_name, o.customer_phone, o.total_amount, o.payment_status, o.status, o.created_at
       FROM orders o
       ORDER BY o.created_at DESC
       LIMIT ?`,
      [parseInt(limit)]
    );
    return success(res, rows);
  } catch (err) { next(err); }
};

const dashboardRecentActivities = async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;
    const [rows] = await query(
      `SELECT al.id, al.action, al.entity_type, al.entity_id, al.created_at,
              u.first_name, u.last_name
       FROM audit_logs al
       LEFT JOIN users u ON al.user_id = u.id
       ORDER BY al.created_at DESC
       LIMIT ?`,
      [parseInt(limit)]
    );
    return success(res, rows);
  } catch (err) { next(err); }
};

module.exports = {
  dashboardOverview,
  dashboardSalesPerformance,
  dashboardSalesByCategory,
  dashboardRevenueExpenses,
  dashboardTopProducts,
  dashboardOrderStatus,
  dashboardInventoryOverview,
  dashboardRecentOrders,
  dashboardRecentActivities,
};
