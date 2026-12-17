const { query } = require("../config/db");
const { success, error } = require("../utils/apiResponse");

const financeOverview = async (req, res, next) => {
  try {
    const [rev] = await query("SELECT COALESCE(SUM(amount),0) as total FROM income_records");
    const [cogs] = await query("SELECT COALESCE(SUM(cogs),0) as total FROM sales");
    const [exp] = await query("SELECT COALESCE(SUM(amount),0) as total FROM expenses");
    const [sales] = await query("SELECT COALESCE(SUM(total_amount),0) as total FROM sales");
    const grossProfit = parseFloat(rev[0].total) - parseFloat(cogs[0].total);
    const netProfit = grossProfit - parseFloat(exp[0].total);

    const [cash] = await query("SELECT COALESCE(SUM(balance),0) as total FROM accounts WHERE type='Cash'");
    const [bank] = await query("SELECT COALESCE(SUM(balance),0) as total FROM accounts WHERE type='Bank'");
    const [ar] = await query("SELECT COALESCE(SUM(remaining_balance),0) as total FROM sales WHERE payment_status != 'Paid'");
    const [ap] = await query("SELECT COALESCE(SUM(outstanding_balance),0) as total FROM suppliers");

    return success(res, {
      total_revenue: parseFloat(rev[0].total),
      cogs: parseFloat(cogs[0].total),
      gross_profit: grossProfit,
      operating_expenses: parseFloat(exp[0].total),
      net_profit: netProfit,
      total_sales: parseFloat(sales[0].total),
      cash_balance: parseFloat(cash[0].total),
      bank_balance: parseFloat(bank[0].total),
      customer_receivables: parseFloat(ar[0].total),
      supplier_payables: parseFloat(ap[0].total),
    });
  } catch (err) { next(err); }
};

const incomeList = async (req, res, next) => {
  try {
    const [rows] = await query("SELECT i.*, CONCAT_WS(' ', c.first_name, c.last_name) as customer_name FROM income_records i LEFT JOIN customers c ON i.customer_id = c.id ORDER BY i.created_at DESC");
    return success(res, rows);
  } catch (err) { next(err); }
};

const incomeCreate = async (req, res, next) => {
  try {
    const { reference_type, reference_id, category, description, amount, income_date, payment_method, customer_id, notes } = req.body;
    const [result] = await query("INSERT INTO income_records (reference_type, reference_id, category, description, amount, income_date, payment_method, customer_id, notes, recorded_by) VALUES (?,?,?,?,?,?,?,?,?,?)",
      [reference_type, reference_id, category, description, amount, income_date, payment_method, customer_id || null, notes, req.user.id]);
    return success(res, { id: result.insertId }, "Income recorded", 201);
  } catch (err) { next(err); }
};

const expenseCategoryList = async (req, res, next) => {
  try {
    const [rows] = await query("SELECT id, name FROM expense_categories WHERE is_active = 1 ORDER BY name ASC");
    return success(res, rows);
  } catch (err) { next(err); }
};

const expenseList = async (req, res, next) => {
  try {
    const [rows] = await query("SELECT e.*, ec.name as category_name, CONCAT_WS(' ', u.first_name, u.last_name) as recorded_by_name FROM expenses e LEFT JOIN expense_categories ec ON e.expense_category_id=ec.id LEFT JOIN users u ON e.recorded_by=u.id ORDER BY e.created_at DESC");
    return success(res, rows);
  } catch (err) { next(err); }
};

const expenseCreate = async (req, res, next) => {
  try {
    const { expense_category_id, title, description, amount, expense_date, payment_method, receipt_attachment } = req.body;
    const [result] = await query("INSERT INTO expenses (expense_category_id, title, description, amount, expense_date, payment_method, receipt_attachment, recorded_by) VALUES (?,?,?,?,?,?,?,?)",
      [expense_category_id, title, description, amount, expense_date, payment_method, receipt_attachment, req.user.id]);
    return success(res, { id: result.insertId }, "Expense recorded", 201);
  } catch (err) { next(err); }
};

const profitLoss = async (req, res, next) => {
  try {
    const { start_date, end_date } = req.query;
    let where = ""; let params = [];
    if (start_date && end_date) { where = "WHERE income_date BETWEEN ? AND ?"; params = [start_date, end_date]; }
    const [income] = await query(`SELECT COALESCE(SUM(amount),0) as total FROM income_records ${where}`, params);
    const [exp] = await query(`SELECT COALESCE(SUM(amount),0) as total FROM expenses ${where.replace("income_date","expense_date")}`, params);
    const [cogs] = await query("SELECT COALESCE(SUM(cogs),0) as total FROM sales WHERE sale_date BETWEEN ? AND ?", [start_date, end_date]);
    const grossProfit = parseFloat(income[0].total) - parseFloat(cogs[0].total);
    const netProfit = grossProfit - parseFloat(exp[0].total);
    return success(res, { income: parseFloat(income[0].total), cogs: parseFloat(cogs[0].total), gross_profit: grossProfit, expenses: parseFloat(exp[0].total), net_profit: netProfit });
  } catch (err) { next(err); }
};

const cashFlow = async (req, res, next) => {
  try {
    const [rows] = await query("SELECT ft.*, a.name as account_name FROM financial_transactions ft LEFT JOIN accounts a ON ft.account_id = a.id ORDER BY ft.transaction_date DESC, ft.created_at DESC LIMIT 100");
    return success(res, rows);
  } catch (err) { next(err); }
};

module.exports = { financeOverview, incomeList, incomeCreate, expenseCategoryList, expenseList, expenseCreate, profitLoss, cashFlow };
