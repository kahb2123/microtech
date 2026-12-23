const { query } = require("../config/db");
const { success, error } = require("../utils/apiResponse");
const { getNetCostOfGoodsSold, getCustomerReturnRevenue } = require("../services/financeMetrics");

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

const whereDate = (col) => `${col} >= ? AND ${col} < DATE_ADD(?, INTERVAL 1 DAY)`;

const dashboardOverview = async (req, res, next) => {
  try {
    const { startDate, endDate } = parseDateRange(req);
    const params = [startDate, endDate];

    const [
      [[salesAgg]],
      [[expRes]],
      [[inventoryRes]],
      [[pendingOrdersRes]],
      [[customersRes]],
      [[ordersAgg]],
    ] = await Promise.all([
      query(
        `SELECT COALESCE(SUM(total_amount),0) as total_sales,
                COUNT(*) as sales_count,
                COALESCE(SUM(amount_paid),0) as revenue,
                COUNT(CASE WHEN amount_paid > 0 THEN 1 END) as payment_count,
                COALESCE(SUM(cogs),0) as cogs
         FROM sales WHERE ${whereDate("sale_date")}`,
        params
      ),
      query(
        `SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE expense_date BETWEEN ? AND ?`,
        params
      ),
      query(
        `SELECT
          (SELECT COUNT(*) FROM products WHERE is_active = 1) as total_products,
          (SELECT COALESCE(SUM(GREATEST(i.quantity_on_hand - i.quantity_reserved, 0)),0)
             FROM products p JOIN inventory i ON i.product_id = p.id WHERE p.is_active = 1) as total_stock,
          (SELECT COUNT(*)
             FROM products p JOIN inventory i ON i.product_id = p.id
             WHERE p.is_active = 1
               AND GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) > 0
               AND GREATEST(i.quantity_on_hand - i.quantity_reserved, 0) <= i.min_stock_level) as low_stock_count`
      ),
      query(
        `SELECT COALESCE(SUM(total_amount),0) as total, COUNT(*) as cnt
         FROM orders
         WHERE status IN ('Pending','Confirmed','Processing','Ready for Pickup','Out for Delivery')`
      ),
      query(
        `SELECT COUNT(*) as total_customers,
                COUNT(CASE WHEN ${whereDate("created_at")} THEN 1 END) as new_customers
         FROM customers`,
        params
      ),
      query(
        `SELECT COALESCE(SUM(total_amount),0) as total_sales,
                COUNT(*) as sales_count,
                COALESCE(SUM(CASE WHEN payment_status = 'Paid' THEN total_amount ELSE 0 END),0) as revenue,
                COUNT(CASE WHEN payment_status = 'Paid' THEN 1 END) as payment_count
         FROM orders
         WHERE status = 'Completed' AND sales_id IS NULL AND ${whereDate("updated_at")}`,
        params
      ),
    ]);

    const returnRevenue = await getCustomerReturnRevenue(startDate, endDate);
    const totalSales = (parseFloat(salesAgg.total_sales) || 0) +
      (parseFloat(ordersAgg.total_sales) || 0) + returnRevenue;
    const salesCount = (parseInt(salesAgg.sales_count) || 0) + (parseInt(ordersAgg.sales_count) || 0);
    const revenueReceived = (parseFloat(salesAgg.revenue) || 0) +
      (parseFloat(ordersAgg.revenue) || 0) + returnRevenue;
    const paymentCount = (parseInt(salesAgg.payment_count) || 0) + (parseInt(ordersAgg.payment_count) || 0);
    const cogs = await getNetCostOfGoodsSold(startDate, endDate);
    const expenses = parseFloat(expRes.total) || 0;

    const grossProfit = totalSales - cogs;
    const netProfit = grossProfit - expenses;
    const profitMargin = totalSales > 0 ? (netProfit / totalSales) * 100 : 0;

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
      total_products: parseInt(inventoryRes.total_products) || 0,
      total_stock: parseInt(inventoryRes.total_stock) || 0,
      low_stock_count: parseInt(inventoryRes.low_stock_count) || 0,
      pending_orders: parseInt(pendingOrdersRes.cnt) || 0,
      pending_order_value: parseFloat(pendingOrdersRes.total) || 0,
      total_customers: parseInt(customersRes.total_customers) || 0,
      new_customers: parseInt(customersRes.new_customers) || 0,
    });
  } catch (err) { next(err); }
};

const dashboardSalesPerformance = async (req, res, next) => {
  try {
    const { startDate, endDate } = parseDateRange(req);
    const params = [startDate, endDate];
    const view = ["daily", "weekly", "monthly", "yearly"].includes(req.query.view) ? req.query.view : "daily";
    const dateBuckets = {
      daily: "DATE_FORMAT(report_date, '%Y-%m-%d')",
      weekly: "DATE_FORMAT(DATE_SUB(report_date, INTERVAL WEEKDAY(report_date) DAY), '%Y-%m-%d')",
      monthly: "DATE_FORMAT(report_date, '%Y-%m')",
      yearly: "DATE_FORMAT(report_date, '%Y')",
    };

    const [rows] = await query(
      `SELECT ${dateBuckets[view]} as date,
              COALESCE(SUM(total_amount),0) as sales,
              COALESCE(SUM(amount_paid),0) as revenue,
              COALESCE(SUM(total_amount - cogs),0) as profit
       FROM (
         SELECT sale_date as report_date, total_amount, amount_paid, cogs
         FROM sales
         UNION ALL
         SELECT DATE(updated_at) as report_date, total_amount,
                CASE WHEN payment_status = 'Paid' THEN total_amount ELSE 0 END as amount_paid, cogs
         FROM orders
         WHERE status = 'Completed' AND sales_id IS NULL
         UNION ALL
         SELECT income_date as report_date, amount as total_amount, amount as amount_paid, 0 as cogs
         FROM income_records
         WHERE reference_type = 'sale_return'
         UNION ALL
         SELECT DATE(created_at) as report_date, 0 as total_amount, 0 as amount_paid,
                -total_cost as cogs
         FROM inventory_batch_movements
         WHERE movement_type = 'Customer Return'
       ) activity
       WHERE ${whereDate("report_date")}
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
              COALESCE(SUM(si.quantity),0) as units_sold,
              COALESCE(SUM(si.total_cost),0) as cost_of_goods,
              COALESCE(SUM(si.total_price - si.total_cost),0) as gross_profit
       FROM (
         SELECT si.product_id, si.total_price, si.quantity, si.total_cost
         FROM sale_items si
         JOIN sales s ON si.sale_id = s.id
         WHERE s.sale_date >= ? AND s.sale_date < DATE_ADD(?, INTERVAL 1 DAY)
         UNION ALL
         SELECT oi.product_id, oi.total_price, oi.quantity, oi.total_cost
         FROM order_items oi
         JOIN orders o ON oi.order_id = o.id
         WHERE o.status = 'Completed' AND o.sales_id IS NULL
           AND o.updated_at >= ? AND o.updated_at < DATE_ADD(?, INTERVAL 1 DAY)
         UNION ALL
         SELECT si.product_id, -(si.unit_price * m.quantity_change) as total_price,
                -m.quantity_change as quantity, -m.total_cost as total_cost
         FROM inventory_batch_movements m
         JOIN sale_items si ON si.id = m.source_sale_item_id
         WHERE m.movement_type = 'Customer Return'
           AND m.created_at >= ? AND m.created_at < DATE_ADD(?, INTERVAL 1 DAY)
       ) si
       JOIN products p ON si.product_id = p.id
       JOIN categories c ON p.category_id = c.id
       GROUP BY c.id, c.name
       ORDER BY total_sales DESC`,
      [...params, ...params, ...params]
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
    const [exp] = await query(
      `SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE expense_date BETWEEN ? AND ?`,
      params
    );

    const revenue = parseFloat(rev[0].total) || 0;
    const costOfGoods = await getNetCostOfGoodsSold(startDate, endDate);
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
              COALESCE(SUM(si.total_price),0) as total_sales,
              COALESCE(SUM(si.total_cost),0) as cost_of_goods,
              COALESCE(SUM(si.total_price - si.total_cost),0) as gross_profit
       FROM (
         SELECT si.product_id, si.quantity, si.total_price, si.total_cost
         FROM sale_items si
         JOIN sales s ON si.sale_id = s.id
         WHERE s.sale_date >= ? AND s.sale_date < DATE_ADD(?, INTERVAL 1 DAY)
         UNION ALL
         SELECT oi.product_id, oi.quantity, oi.total_price, oi.total_cost
         FROM order_items oi
         JOIN orders o ON oi.order_id = o.id
         WHERE o.status = 'Completed' AND o.sales_id IS NULL
           AND o.updated_at >= ? AND o.updated_at < DATE_ADD(?, INTERVAL 1 DAY)
         UNION ALL
         SELECT si.product_id, -m.quantity_change as quantity,
                -(si.unit_price * m.quantity_change) as total_price, -m.total_cost as total_cost
         FROM inventory_batch_movements m
         JOIN sale_items si ON si.id = m.source_sale_item_id
         WHERE m.movement_type = 'Customer Return'
           AND m.created_at >= ? AND m.created_at < DATE_ADD(?, INTERVAL 1 DAY)
       ) si
       JOIN products p ON si.product_id = p.id
       GROUP BY p.id, p.name, p.sku, p.brand, p.model
       ORDER BY units_sold DESC
       LIMIT 10`,
      [...params, ...params, ...params]
    );

    return success(res, rows);
  } catch (err) { next(err); }
};

const dashboardOrderStatus = async (req, res, next) => {
  try {
    const { startDate, endDate } = parseDateRange(req);
    const params = [startDate, endDate];

    const [rows] = await query(
      `SELECT payment_status as status, COUNT(*) as count FROM sales WHERE ${whereDate("sale_date")} GROUP BY payment_status`,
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
    const parsedLimit = Number.parseInt(limit, 10);
    const take = Number.isFinite(parsedLimit) ? Math.min(100, Math.max(1, parsedLimit)) : 10;
    const [rows] = await query(
      `SELECT o.id, o.order_number, o.customer_name, o.customer_phone, o.total_amount, o.payment_status, o.status, o.created_at
       FROM orders o
       ORDER BY o.created_at DESC
       LIMIT ?`,
      [take]
    );
    return success(res, rows);
  } catch (err) { next(err); }
};

const dashboardRecentActivities = async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;
    const parsedLimit = Number.parseInt(limit, 10);
    const take = Number.isFinite(parsedLimit) ? Math.min(100, Math.max(1, parsedLimit)) : 10;
    const [rows] = await query(
      `SELECT al.id, al.action, al.entity_type, al.entity_id, al.created_at,
              u.first_name, u.last_name
       FROM audit_logs al
       LEFT JOIN users u ON al.user_id = u.id
       ORDER BY al.created_at DESC
       LIMIT ?`,
      [take]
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
