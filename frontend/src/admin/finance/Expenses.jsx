import { useState, useEffect } from "react";
import LocalizedText from "../../components/LocalizedText";
import API from "../../services/api";
import { Search, Filter, Calendar, FileText, Plus, DollarSign, TrendingUp, X } from "lucide-react";
import { formatCurrency, badgeClass } from "../../utils/badge";
import { useAuth } from "../../context/AuthContext";

const todayDate = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const responseList = (response) => response.data.data?.data || response.data.data || response.data || [];

const emptyExpenseForm = () => ({
  expense_title: "",
  expense_category: "Office Supplies",
  description: "",
  amount: "",
  payment_method: "Cash",
  paid_to: "",
  expense_date: todayDate(),
  reference_number: "",
  notes: "",
});

const EXPENSE_CATEGORIES = [
  "Rent",
  "Electricity and Water",
  "Internet and Telephone",
  "Employee Salaries",
  "Transportation",
  "Office Supplies",
  "Marketing and Advertising",
  "Equipment and Maintenance",
  "Bank Charges",
  "Taxes and Government Fees",
  "Other Expenses",
];

const PAYMENT_METHODS = ["Cash", "Bank transfer", "Telebirr", "Card", "Other"];
const PAYMENT_STATUSES = ["paid", "Partially Paid", "Unpaid"];

const AdminExpenses = () => {
  const { hasPermission } = useAuth();
  const canManageFinance = hasPermission("manage_finance");

  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [total, setTotal] = useState(0);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyExpenseForm());
  const [actionError, setActionError] = useState("");

  const fetchExpenses = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (categoryFilter) params.set("expense_category", categoryFilter);
    if (statusFilter) params.set("payment_status", statusFilter);
    if (startDate) params.set("start_date", startDate);
    if (endDate) params.set("end_date", endDate);
    params.set("page", page);
    params.set("limit", limit);
    try {
      const r = await API.get(`/finance/expenses?${params}`);
      const data = responseList(r);
      const rows = Array.isArray(data.rows) ? data.rows : Array.isArray(data) ? data : [];
      setExpenses(rows);
      setTotal(Number(data.total || rows.length));
    } catch (e) {
      setExpenses([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchExpenses(); }, [search, categoryFilter, statusFilter, startDate, endDate, page]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setActionError("");
    if (!form.expense_title || !form.amount) { setActionError("Title and amount are required."); return; }
    setSaving(true);
    try {
      await API.post("/finance/expenses", {
        ...form,
        amount: Number(form.amount),
      });
      setForm(emptyExpenseForm());
      setOpen(false);
      await fetchExpenses();
    } catch (e) {
      setActionError(e.response?.data?.message || "Failed to record expense.");
    } finally {
      setSaving(false);
    }
  };

  const filtered = expenses.filter((it) => {
    const matchSearch = !search ||
      (it.expense_title && it.expense_title.toLowerCase().includes(search.toLowerCase())) ||
      (it.paid_to && it.paid_to.toLowerCase().includes(search.toLowerCase())) ||
      (it.description && it.description.toLowerCase().includes(search.toLowerCase()));
    const matchCat = !categoryFilter || it.expense_category === categoryFilter;
    const matchStatus = !statusFilter || it.payment_status === statusFilter;
    return matchSearch && matchCat && matchStatus;
  });

  const totalExpenses = filtered.reduce((s, it) => s + Number(it.amount || 0), 0);
  const paid = filtered.filter((i) => i.payment_status === "paid").reduce((s, it) => s + Number(it.amount || 0), 0);
  const unpaid = filtered.filter((i) => i.payment_status === "Unpaid").reduce((s, it) => s + Number(it.amount || 0), 0);
  const partial = filtered.filter((i) => i.payment_status === "Partially Paid").reduce((s, it) => s + Number(it.amount || 0), 0);

  return (
    <div className="p-3 sm:p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-dark"><LocalizedText>Expense Management</LocalizedText></h1>
          <p className="text-sm text-gray-500">Track operating expenses and payments to suppliers.</p>
        </div>
        <button onClick={() => { setForm(emptyExpenseForm()); setOpen(true); }} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Add Expense
        </button>
      </div>

      {actionError && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{actionError}</p>}

      <div className="rounded-xl border border-gray-100 bg-white p-4 sm:p-6 shadow-sm mb-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
          <div className="rounded-lg border border-gray-100 p-4">
            <div className="text-2xl font-bold text-dark">{formatCurrency(totalExpenses)}</div>
            <div className="text-xs text-gray-500 uppercase tracking-wider">Total Expenses</div>
          </div>
          <div className="rounded-lg border border-gray-100 p-4">
            <div className="text-2xl font-bold text-dark">{formatCurrency(paid)}</div>
            <div className="text-xs text-gray-500 uppercase tracking-wider">Paid</div>
          </div>
          <div className="rounded-lg border border-gray-100 p-4">
            <div className="text-2xl font-bold text-dark">{formatCurrency(unpaid)}</div>
            <div className="text-xs text-gray-500 uppercase tracking-wider">Unpaid</div>
          </div>
          <div className="rounded-lg border border-gray-100 p-4">
            <div className="text-2xl font-bold text-dark">{formatCurrency(partial)}</div>
            <div className="text-xs text-gray-500 uppercase tracking-wider">Partially Paid</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 mb-4">
          <input className="input w-full sm:w-64" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search title, supplier, description..." />
          <select className="input" value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}>
            <option value="">All Categories</option>
            {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="input" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Status</option>
            {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <div className="flex gap-2">
            <input className="input" type="date" value={startDate} onChange={(e) => { setStartDate(e.target.value); setPage(1); }} />
            <input className="input" type="date" value={endDate} onChange={(e) => { setEndDate(e.target.value); setPage(1); }} />
          </div>
          <button onClick={() => { setSearch(""); setCategoryFilter(""); setStatusFilter(""); setStartDate(""); setEndDate(""); setPage(1); }} className="px-3 py-2 rounded border border-gray-200 text-sm text-gray-700 hover:bg-gray-50">Reset</button>
        </div>

        <div className="overflow-x-auto">
          <table className="table text-sm">
            <thead>
              <tr>
                <th>Title</th><th>Category</th><th>Paid To</th><th className="text-right">Amount</th><th className="text-center">Method</th><th className="text-center">Status</th><th className="text-right">Date</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" className="py-8 text-center text-gray-500">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan="7" className="py-8 text-center text-gray-500">No expense records found.</td></tr>
              ) : filtered.slice((page - 1) * limit, page * limit).map((it) => (
                <tr key={it.id} className="hover:bg-gray-50">
                  <td className="text-sm font-medium text-dark">{it.expense_title}</td>
                  <td className="text-sm text-gray-700">{it.expense_category || "-"}</td>
                  <td className="text-sm text-gray-600">{it.paid_to || "-"}</td>
                  <td className="text-sm font-medium text-dark text-right">{formatCurrency(it.amount)}</td>
                  <td className="text-center text-sm text-gray-600">{it.payment_method || "-"}</td>
                  <td className="text-center"><span className={`px-2 py-0.5 rounded text-xs font-medium ${badgeClass(it.payment_status)}`}>{it.payment_status}</span></td>
                  <td className="text-sm text-gray-500 text-right">{it.expense_date ? new Date(it.expense_date).toLocaleDateString() : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filtered.length > 0 && (
          <div className="mt-4 flex items-center justify-between">
            <div className="text-sm text-gray-500">
              Showing {(page - 1) * limit + 1} to {Math.min(page * limit, filtered.length)} of {filtered.length}
            </div>
            <div className="flex gap-1">
              <button disabled={page === 1} onClick={() => setPage(page - 1)} className="px-3 py-1.5 rounded border border-gray-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed">Prev</button>
              <button disabled={page * limit >= filtered.length} onClick={() => setPage(page + 1)} className="px-3 py-1.5 rounded border border-gray-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed">Next</button>
            </div>
          </div>
        )}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl p-6 sm:p-8 mx-4">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-dark">Record Expense</h2>
              <button type="button" onClick={() => setOpen(false)} className="text-gray-400 hover:text-dark"><X size={22} /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="label block">Expense Title</label>
                <input className="input" required value={form.expense_title} onChange={(e) => setForm({ ...form, expense_title: e.target.value })} />
              </div>
              <div>
                <label className="label block">Category</label>
                <select className="input" required value={form.expense_category} onChange={(e) => setForm({ ...form, expense_category: e.target.value })}>
                  {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="label block">Description</label>
                <textarea className="input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div>
                <label className="label block">Amount (Br)</label>
                <input className="input" type="number" min="0.01" step="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              </div>
              <div>
                <label className="label block">Payment Method</label>
                <select className="input" required value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })}>
                  {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="label block">Paid To / Supplier</label>
                <input className="input" value={form.paid_to} onChange={(e) => setForm({ ...form, paid_to: e.target.value })} />
              </div>
              <div>
                <label className="label block">Expense Date</label>
                <input className="input" type="date" required value={form.expense_date} onChange={(e) => setForm({ ...form, expense_date: e.target.value })} />
              </div>
              <div>
                <label className="label block">Reference Number</label>
                <input className="input" value={form.reference_number} onChange={(e) => setForm({ ...form, reference_number: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="label block">Notes</label>
                <textarea className="input" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 rounded border border-gray-200 text-sm text-gray-700 hover:bg-gray-50">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary px-4 py-2 text-sm disabled:opacity-50">{saving ? "Saving..." : "Record Expense"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminExpenses;

