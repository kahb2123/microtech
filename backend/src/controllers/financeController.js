const { query } = require("../config/db");
const { success, error } = require("../utils/apiResponse");

async function listIncome(req, res, next) {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;
    const where = [];
    const params = [];
    if (req.query.q) { where.push("(transaction_id LIKE ? OR customer_name LIKE ? OR description LIKE ?)"); params.push(`%${req.query.q}%`,`%${req.query.q}%`,`%${req.query.q}%`); }
    if (req.query.income_category) { where.push("income_category = ?"); params.push(req.query.income_category); }
    if (req.query.payment_status) { where.push("payment_status = ?"); params.push(req.query.payment_status); }
    if (req.query.start_date && req.query.end_date) { where.push("transaction_date BETWEEN ? AND ?"); params.push(req.query.start_date, req.query.end_date); }
    const whereSql = where.length ? "WHERE " + where.join(" AND ") : "";
    const [[rows], [count]] = await Promise.all([
      query(`SELECT * FROM income_transactions ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [...params, limit, offset]),
      query(`SELECT COUNT(*) as total FROM income_transactions ${whereSql}`, params)
    ]);
    return success(res, { rows, page, limit, total: count[0].total }, "Income list");
  } catch (err) { next(err); }
}

async function createIncome(req, res, next) {
  try {
    const { income_title, income_category, description, amount, payment_method, received_from, transaction_date, reference_number, notes } = req.body;
    if (!income_title || !amount) return error(res, "Title and amount required", 400);
    const transaction_id = `INC-${Date.now()}`;
    await query(
      `INSERT INTO income_transactions (transaction_id,income_source,income_category,description,amount,payment_method,customer_name,payment_status,transaction_date,transaction_type,reference_number,notes,created_by)
       VALUES (?,?,?,?,?,?,?,'paid',?,'Manual',?,?,?)`,
      [transaction_id, income_title, income_category || 'Other Income', description, amount, payment_method || 'Cash', received_from, transaction_date, reference_number || null, notes || null, req.user.id]
    );
    return success(res, { transaction_id }, "Income recorded", 201);
  } catch (err) { next(err); }
}

async function listExpenses(req, res, next) {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;
    const where = [];
    const params = [];
    if (req.query.q) { where.push("(expense_title LIKE ? OR paid_to LIKE ? OR description LIKE ?)"); params.push(`%${req.query.q}%`,`%${req.query.q}%`,`%${req.query.q}%`); }
    if (req.query.expense_category) { where.push("expense_category = ?"); params.push(req.query.expense_category); }
    if (req.query.payment_status) { where.push("payment_status = ?"); params.push(req.query.payment_status); }
    if (req.query.start_date && req.query.end_date) { where.push("expense_date BETWEEN ? AND ?"); params.push(req.query.start_date, req.query.end_date); }
    const whereSql = where.length ? "WHERE " + where.join(" AND ") : "";
    const [[rows], [count]] = await Promise.all([
      query(`SELECT * FROM expense_transactions ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [...params, limit, offset]),
      query(`SELECT COUNT(*) as total FROM expense_transactions ${whereSql}`, params)
    ]);
    return success(res, { rows, page, limit, total: count[0].total }, "Expense list");
  } catch (err) { next(err); }
}

async function createExpense(req, res, next) {
  try {
    const { expense_title, expense_category, description, amount, payment_method, paid_to, expense_date, reference_number, notes } = req.body;
    if (!expense_title || !amount) return error(res, "Title and amount required", 400);
    await query(
      `INSERT INTO expense_transactions (expense_title,expense_category,description,amount,payment_method,paid_to,expense_date,reference_number,notes,payment_status,created_by)
       VALUES (?,?,?,?,?,?,?,?,?,'paid',?)`,
      [expense_title, expense_category || 'Other Expenses', description, amount, payment_method || 'Cash', paid_to, expense_date, reference_number || null, notes || null, req.user.id]
    );
    return success(res, {}, "Expense recorded", 201);
  } catch (err) { next(err); }
}

async function financialDashboard(req, res, next) {
  try {
    const { start_date, end_date } = req.query;
    const hasRange = Boolean(start_date && end_date);
    const incomeDateFilter = hasRange ? "WHERE transaction_date BETWEEN ? AND ?" : "";
    const legacyIncomeDateFilter = hasRange
      ? "WHERE legacy.income_date BETWEEN ? AND ? AND"
      : "WHERE";
    const expenseDateFilter = hasRange ? "WHERE expense_date BETWEEN ? AND ?" : "";
    const legacyExpenseDateFilter = hasRange ? "WHERE legacy.expense_date BETWEEN ? AND ?" : "";
    const rangeParams = hasRange ? [start_date, end_date] : [];

    const [incomeRows] = await query(
      `SELECT amount, payment_method, payment_status
       FROM income_transactions ${incomeDateFilter}
       UNION ALL
       SELECT legacy.amount, legacy.payment_method, 'paid' AS payment_status
       FROM income_records legacy
       ${legacyIncomeDateFilter}
         NOT EXISTS (
           SELECT 1 FROM income_transactions current_income
           WHERE current_income.reference_type = legacy.reference_type
             AND current_income.reference_id = legacy.reference_id
         )`,
      [...rangeParams, ...rangeParams]
    );
    const [expenseRows] = await query(
      `SELECT amount, payment_method, payment_status
       FROM expense_transactions ${expenseDateFilter}
       UNION ALL
       SELECT legacy.amount, legacy.payment_method, 'paid' AS payment_status
       FROM expenses legacy ${legacyExpenseDateFilter}`,
      [...rangeParams, ...rangeParams]
    );

    const totalRevenue = incomeRows.reduce((s, r) => s + Number(r.amount || 0), 0);
    const totalExpenses = expenseRows.reduce((s, r) => s + Number(r.amount || 0), 0);

    const cashReceived = incomeRows.reduce((s, r) => s + (String(r.payment_method).toLowerCase() === "cash" ? Number(r.amount || 0) : 0), 0);
    const bankPaymentsReceived = incomeRows.reduce((s, r) => s + (String(r.payment_method).toLowerCase().includes("bank") ? Number(r.amount || 0) : 0), 0);
    const mobileMoneyReceived = incomeRows.reduce((s, r) => s + (String(r.payment_method).toLowerCase().includes("telebirr") || String(r.payment_method).toLowerCase().includes("mobile") ? Number(r.amount || 0) : 0), 0);

    const paidExpenses = expenseRows.reduce((s, r) => s + (String(r.payment_status).toLowerCase() === "paid" ? Number(r.amount || 0) : 0), 0);
    const unpaidExpenses = expenseRows.reduce((s, r) => s + (String(r.payment_status).toLowerCase() === "unpaid" ? Number(r.amount || 0) : 0), 0);

    const [arRows] = await query(
      `SELECT
         COALESCE((SELECT SUM(balance) FROM accounts_receivable), 0) +
         COALESCE((
           SELECT SUM(s.remaining_balance)
           FROM sales s
           WHERE LOWER(COALESCE(s.payment_status, '')) <> 'paid'
             AND NOT EXISTS (
               SELECT 1 FROM accounts_receivable ar
               WHERE ar.reference_type = 'sale' AND ar.reference_id = s.id
             )
         ), 0) AS total`
    );
    const [apRows] = await query(
      `SELECT
         COALESCE((SELECT SUM(balance) FROM accounts_payable), 0) +
         COALESCE((
           SELECT SUM(s.outstanding_balance)
           FROM suppliers s
           WHERE NOT EXISTS (
             SELECT 1 FROM accounts_payable ap
             WHERE ap.reference_type = 'supplier' AND ap.reference_id = s.id
           )
         ), 0) AS total`
    );

    return success(res, {
      totalRevenue,
      totalExpenses,
      netProfit: totalRevenue - totalExpenses,
      cashReceived,
      bankPaymentsReceived,
      mobileMoneyReceived,
      totalExpensesPaid: paidExpenses,
      unpaidExpenses,
      accountsReceivable: Number(arRows[0] && arRows[0].total ? arRows[0].total : 0),
      accountsPayable: Number(apRows[0] && apRows[0].total ? apRows[0].total : 0),
    });
  } catch (err) { next(err); }
}

async function financialReports(req, res, next) {
  try {
    const { start_date, end_date } = req.query;
    const hasRange = Boolean(start_date && end_date);
    const incomeDateFilter = hasRange ? "WHERE transaction_date BETWEEN ? AND ?" : "";
    const legacyIncomeDateFilter = hasRange
      ? "WHERE legacy.income_date BETWEEN ? AND ? AND"
      : "WHERE";
    const expenseDateFilter = hasRange ? "WHERE expense_date BETWEEN ? AND ?" : "";
    const legacyExpenseDateFilter = hasRange ? "WHERE legacy.expense_date BETWEEN ? AND ?" : "";
    const rangeParams = hasRange ? [start_date, end_date] : [];

    const [income] = await query(
      `SELECT category, COUNT(*) AS count, SUM(amount) AS total
       FROM (
         SELECT COALESCE(income_category, 'Other Income') AS category, amount
         FROM income_transactions ${incomeDateFilter}
         UNION ALL
         SELECT legacy.category, legacy.amount
         FROM income_records legacy
         ${legacyIncomeDateFilter}
           NOT EXISTS (
             SELECT 1 FROM income_transactions current_income
             WHERE current_income.reference_type = legacy.reference_type
               AND current_income.reference_id = legacy.reference_id
           )
       ) income_sources
       GROUP BY category`,
      [...rangeParams, ...rangeParams]
    );
    const [expenses] = await query(
      `SELECT category, COUNT(*) AS count, SUM(amount) AS total
       FROM (
         SELECT COALESCE(expense_category, 'Other Expenses') AS category, amount
         FROM expense_transactions ${expenseDateFilter}
         UNION ALL
         SELECT COALESCE(category.name, 'Other Expenses') AS category, legacy.amount
         FROM expenses legacy
         LEFT JOIN expense_categories category ON category.id = legacy.expense_category_id
         ${legacyExpenseDateFilter}
       ) expense_sources
       GROUP BY category`,
      [...rangeParams, ...rangeParams]
    );
    return success(res, { income, expenses });
  } catch (err) { next(err); }
}

async function createAutoIncome(req, res, next) {
  try {
    const { transaction_id, income_source, reference_type, reference_id, customer_name, description, amount, payment_method, payment_status, transaction_date, created_by, transaction_type = 'System Generated', income_category, reference_number, notes } = req.body;
    const [exists] = await query(`SELECT id FROM income_transactions WHERE reference_type = ? AND reference_id = ?`, [reference_type, reference_id]);
    if (exists.length) return success(res, {}, "Already recorded");
    await query(
      `INSERT INTO income_transactions (transaction_id,income_source,reference_type,reference_id,customer_name,description,amount,payment_method,payment_status,transaction_date,transaction_type,income_category,reference_number,notes,created_by)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [transaction_id, income_source, reference_type, reference_id, customer_name, description, amount, payment_method || 'Cash', payment_status || 'paid', transaction_date, transaction_type, income_category, reference_number || null, notes || null, created_by || req.user.id]
    );
    return success(res, { transaction_id }, "Auto income created", 201);
  } catch (err) { next(err); }
}

module.exports = { listIncome, createIncome, listExpenses, createExpense, financialDashboard, financialReports, createAutoIncome };
