const { query } = require("../config/db");

const getNetCostOfGoodsSold = async (startDate, endDate) => {
  const hasRange = Boolean(startDate && endDate);
  const salesWhere = hasRange
    ? "WHERE sale_date >= ? AND sale_date < DATE_ADD(?, INTERVAL 1 DAY)"
    : "";
  const ordersWhere = `WHERE status = 'Completed' AND sales_id IS NULL${hasRange
    ? " AND updated_at >= ? AND updated_at < DATE_ADD(?, INTERVAL 1 DAY)"
    : ""}`;
  const returnsWhere = `WHERE movement_type = 'Customer Return'${hasRange
    ? " AND created_at >= ? AND created_at < DATE_ADD(?, INTERVAL 1 DAY)"
    : ""}`;
  const params = hasRange
    ? [startDate, endDate, startDate, endDate, startDate, endDate]
    : [];
  const [rows] = await query(
    `SELECT
       COALESCE((SELECT SUM(cogs) FROM sales ${salesWhere}), 0)
       + COALESCE((SELECT SUM(cogs) FROM orders ${ordersWhere}), 0)
       - COALESCE((SELECT SUM(total_cost) FROM inventory_batch_movements ${returnsWhere}), 0) AS total`,
    params
  );
  return Number(rows[0].total) || 0;
};

const getCustomerReturnRevenue = async (startDate, endDate) => {
  const where = `WHERE reference_type = 'sale_return'${startDate && endDate
    ? " AND income_date >= ? AND income_date < DATE_ADD(?, INTERVAL 1 DAY)"
    : ""}`;
  const params = startDate && endDate ? [startDate, endDate] : [];
  const [rows] = await query(
    `SELECT COALESCE(SUM(amount), 0) AS total FROM income_records ${where}`,
    params
  );
  return Number(rows[0].total) || 0;
};

module.exports = { getNetCostOfGoodsSold, getCustomerReturnRevenue };
