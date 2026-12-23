import { useState, useEffect } from "react";
import LocalizedText from "../components/LocalizedText";
import API from "../services/api";
import { formatCurrency } from "../utils/badge";

const todayDate = () => {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

const createIncomeForm = () => ({
  reference_type: "sale",
  reference_id: "",
  category: "Product Sales",
  description: "",
  amount: "",
  income_date: todayDate(),
  payment_method: "Cash",
  customer_id: "",
  notes: "",
});

const createExpenseForm = () => ({
  expense_category_id: "",
  title: "",
  description: "",
  amount: "",
  expense_date: todayDate(),
  payment_method: "Cash",
  receipt_attachment: "",
});

const responseData = (response) => response.data.data?.data || response.data.data || response.data || [];

const AdminFinance = () => {
  const [overview, setOverview] = useState({});
  const [income, setIncome] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [savingIncome, setSavingIncome] = useState(false);
  const [savingExpense, setSavingExpense] = useState(false);
  const [incForm, setIncForm] = useState(createIncomeForm);
  const [expForm, setExpForm] = useState(createExpenseForm);

  const load = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [overviewResponse, incomeResponse, expenseResponse, categoryResponse] = await Promise.all([
        API.get("/finance/overview"),
        API.get("/finance/income"),
        API.get("/finance/expenses"),
        API.get("/finance/expense-categories"),
      ]);
      setOverview(responseData(overviewResponse) || {});
      setIncome(responseData(incomeResponse));
      setExpenses(responseData(expenseResponse));
      setExpenseCategories(responseData(categoryResponse));
    } catch (error) {
      setLoadError(error.response?.data?.message || "Unable to load financial records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const recordIncome = async (event) => {
    event.preventDefault();
    setActionError("");
    setSavingIncome(true);
    try {
      await API.post("/finance/income", {
        ...incForm,
        reference_id: Number(incForm.reference_id),
        amount: Number(incForm.amount),
        customer_id: incForm.customer_id || null,
      });
      setIncForm(createIncomeForm());
      await load();
    } catch (error) {
      setActionError(error.response?.data?.message || "Unable to record income.");
    } finally {
      setSavingIncome(false);
    }
  };

  const recordExpense = async (event) => {
    event.preventDefault();
    setActionError("");
    setSavingExpense(true);
    try {
      await API.post("/finance/expenses", {
        ...expForm,
        expense_category_id: Number(expForm.expense_category_id),
        amount: Number(expForm.amount),
      });
      setExpForm(createExpenseForm());
      await load();
    } catch (error) {
      setActionError(error.response?.data?.message || "Unable to record expense.");
    } finally {
      setSavingExpense(false);
    }
  };

  return (
    <div className="p-3 sm:p-6">
      <h1 className="mb-6 text-2xl font-bold text-dark sm:mb-8"><LocalizedText>Financial Management</LocalizedText></h1>
      {loadError && <p role="alert" className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">{loadError}</p>}
      {actionError && <p role="alert" className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">{actionError}</p>}

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 sm:gap-6">
        {[["Total Revenue", overview.total_revenue, "text-primary"], ["COGS", overview.cogs, "text-red-600"], ["Gross Profit", overview.gross_profit, "text-green-600"], ["Net Profit", overview.net_profit, "text-green-600"]].map(([title, value, color]) => (
          <div key={title} className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="text-2xl font-bold text-dark">{formatCurrency(value)}</div>
            <div className={`text-sm font-medium ${color}`}>{title}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="mb-4 font-semibold text-dark">Record Income</h2>
          <form onSubmit={recordIncome} className="space-y-3">
            <div>
              <label className="label" htmlFor="income-reference-type">Reference type</label>
              <select id="income-reference-type" className="input" value={incForm.reference_type} onChange={(event) => setIncForm({ ...incForm, reference_type: event.target.value })}>
                <option value="sale">Sale</option>
                <option value="service">Service</option>
                <option value="repair">Repair</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="income-reference-id">Reference ID</label>
              <input id="income-reference-id" className="input" type="number" min="1" step="1" value={incForm.reference_id} onChange={(event) => setIncForm({ ...incForm, reference_id: event.target.value })} required />
            </div>
            <div>
              <label className="label" htmlFor="income-category">Category</label>
              <select id="income-category" className="input" value={incForm.category} onChange={(event) => setIncForm({ ...incForm, category: event.target.value })}>
                <option>Product Sales</option>
                <option>Maintenance Services</option>
                <option>Repair Services</option>
                <option>Other Income</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="income-description">Description</label>
              <input id="income-description" className="input" value={incForm.description} onChange={(event) => setIncForm({ ...incForm, description: event.target.value })} required />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="income-amount">Amount (Br)</label>
                <input id="income-amount" className="input" type="number" min="0.01" step="0.01" value={incForm.amount} onChange={(event) => setIncForm({ ...incForm, amount: event.target.value })} required />
              </div>
              <div>
                <label className="label" htmlFor="income-date">Date</label>
                <input id="income-date" className="input" type="date" value={incForm.income_date} onChange={(event) => setIncForm({ ...incForm, income_date: event.target.value })} required />
              </div>
            </div>
            <button type="submit" disabled={savingIncome} className="btn-primary w-full disabled:cursor-not-allowed">
              {savingIncome ? "Saving..." : "Record Income"}
            </button>
          </form>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="mb-4 font-semibold text-dark">Record Expense</h2>
          <form onSubmit={recordExpense} className="space-y-3">
            <div>
              <label className="label" htmlFor="expense-category">Category</label>
              <select id="expense-category" className="input" value={expForm.expense_category_id} onChange={(event) => setExpForm({ ...expForm, expense_category_id: event.target.value })} required>
                <option value="">Select a category</option>
                {expenseCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="expense-title">Expense title</label>
              <input id="expense-title" className="input" value={expForm.title} onChange={(event) => setExpForm({ ...expForm, title: event.target.value })} required />
            </div>
            <div>
              <label className="label" htmlFor="expense-description">Description</label>
              <input id="expense-description" className="input" value={expForm.description} onChange={(event) => setExpForm({ ...expForm, description: event.target.value })} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="expense-amount">Amount (Br)</label>
                <input id="expense-amount" className="input" type="number" min="0.01" step="0.01" value={expForm.amount} onChange={(event) => setExpForm({ ...expForm, amount: event.target.value })} required />
              </div>
              <div>
                <label className="label" htmlFor="expense-date">Date</label>
                <input id="expense-date" className="input" type="date" value={expForm.expense_date} onChange={(event) => setExpForm({ ...expForm, expense_date: event.target.value })} required />
              </div>
            </div>
            <button type="submit" disabled={savingExpense || expenseCategories.length === 0} className="btn-primary w-full disabled:cursor-not-allowed">
              {savingExpense ? "Saving..." : "Record Expense"}
            </button>
          </form>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="mb-4 font-semibold text-dark">Recent Income</h2>
          <div className="overflow-x-auto">
            <table className="table text-sm">
              <thead><tr><th>Description</th><th>Category</th><th className="text-right">Amount</th><th className="text-right">Date</th></tr></thead>
              <tbody>
                {loading ? <tr><td colSpan="4" className="py-6 text-center text-gray-500">Loading...</td></tr> : income.length === 0 ? <tr><td colSpan="4" className="py-6 text-center text-gray-500">No income records yet.</td></tr> : income.map((entry) => (
                  <tr key={entry.id}>
                    <td>{entry.description || "-"}</td>
                    <td>{entry.category}</td>
                    <td className="text-right">{formatCurrency(entry.amount)}</td>
                    <td className="text-right">{new Date(entry.income_date).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="mb-4 font-semibold text-dark">Recent Expenses</h2>
          <div className="overflow-x-auto">
            <table className="table text-sm">
              <thead><tr><th>Title</th><th>Category</th><th className="text-right">Amount</th><th className="text-right">Date</th></tr></thead>
              <tbody>
                {loading ? <tr><td colSpan="4" className="py-6 text-center text-gray-500">Loading...</td></tr> : expenses.length === 0 ? <tr><td colSpan="4" className="py-6 text-center text-gray-500">No expenses recorded yet.</td></tr> : expenses.map((expense) => (
                  <tr key={expense.id}>
                    <td className="font-medium text-dark">{expense.title}</td>
                    <td className="text-gray-500">{expense.category_name || "-"}</td>
                    <td className="text-right text-gray-500">{formatCurrency(expense.amount)}</td>
                    <td className="text-right text-gray-500">{new Date(expense.expense_date || expense.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminFinance;
