import { useState, useEffect } from "react";
import LocalizedText from "../../components/LocalizedText";
import API from "../../services/api";
import { Search, Filter, Calendar, FileText, Plus, DollarSign, TrendingUp, X } from "lucide-react";
import { formatCurrency, badgeClass } from "../../utils/badge";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";

const todayDate = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const responseList = (response) => response.data.data?.data || response.data.data || response.data || [];

const emptyIncomeForm = () => ({
  income_title: "",
  income_category: "Product Sales",
  description: "",
  amount: "",
  payment_method: "Cash",
  received_from: "",
  transaction_date: todayDate(),
  reference_number: "",
  notes: "",
});

const INCOME_CATEGORIES = [
  "Product Sales",
  "Computer Maintenance",
  "Repair Services",
  "Installation Services",
  "Other Services",
  "Other Income",
];

const PAYMENT_METHODS = ["Cash", "Bank transfer", "Telebirr", "Card", "Other"];
const PAYMENT_STATUSES = ["paid", "Partially Paid", "Unpaid"];

const AdminIncome = () => {
  const { hasPermission } = useAuth();
  const { t } = useLanguage();
  const canManageFinance = hasPermission("manage_finance");

  const [income, setIncome] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [limit] = useState(20);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyIncomeForm());
  const [actionError, setActionError] = useState("");

  const fetchIncome = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (categoryFilter) params.set("income_category", categoryFilter);
    if (statusFilter) params.set("payment_status", statusFilter);
    if (startDate) params.set("start_date", startDate);
    if (endDate) params.set("end_date", endDate);
    params.set("page", page);
    params.set("limit", limit);
    try {
      const r = await API.get(`/finance/income?${params}`);
      const data = responseList(r);
      const rows = Array.isArray(data.rows) ? data.rows : Array.isArray(data) ? data : [];
      setIncome(rows);
      setTotal(Number(data.total || data.total_count || rows.length));
    } catch (e) {
      setIncome([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchIncome(); }, [search, categoryFilter, statusFilter, startDate, endDate, page]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setActionError("");
    if (!canManageFinance) { setActionError("Not authorized to record manual income."); return; }
    if (!form.income_title || !form.amount) { setActionError("Title and amount are required."); return; }
    setSaving(true);
    try {
      await API.post("/finance/income", {
        ...form,
        amount: Number(form.amount),
      });
      setForm(emptyIncomeForm());
      setOpen(false);
      await fetchIncome();
    } catch (e) {
      setActionError(e.response?.data?.message || "Failed to record income.");
    } finally {
      setSaving(false);
    }
  };

  const filtered = income.filter((it) => {
    const matchSearch = !search ||
      (it.transaction_id && it.transaction_id.toLowerCase().includes(search.toLowerCase())) ||
      (it.customer_name && it.customer_name.toLowerCase().includes(search.toLowerCase())) ||
      (it.description && it.description.toLowerCase().includes(search.toLowerCase()));
    const matchCat = !categoryFilter || it.income_category === categoryFilter;
    const matchStatus = !statusFilter || it.payment_status === statusFilter;
    return matchSearch && matchCat && matchStatus;
  });

  const totalRevenue = filtered.reduce((s, it) => s + Number(it.amount || 0), 0);

  return (
    <div className="p-3 sm:p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-dark"><LocalizedText>Income Management</LocalizedText></h1>
          <p className="text-sm text-gray-500">Track all system-generated and manually recorded income.</p>
        </div>
        <div className="flex items-center gap-2">
          {canManageFinance && (
            <button onClick={() => { setForm(emptyIncomeForm()); setOpen(true); }} className="btn-primary flex items-center gap-2">
              <Plus size={16} /> Add Income
            </button>
          )}
        </div>
      </div>

      {actionError && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{actionError}</p>}

      <div className="rounded-xl border border-gray-100 bg-white p-4 sm:p-6 shadow-sm mb-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 lg:grid-cols-4 mb-6">
          <div className="rounded-lg border border-gray-100 p-4">
            <div className="text-2xl font-bold text-dark">{formatCurrency(totalRevenue)}</div>
            <div className="text-xs text-gray-500 uppercase tracking-wider">Total Income</div>
          </div>
          <div className="rounded-lg border border-gray-100 p-4">
            <div className="text-2xl font-bold text-dark">{filtered.length}</div>
            <div className="text-xs text-gray-500 uppercase tracking-wider">Transactions</div>
          </div>
          <div className="rounded-lg border border-gray-100 p-4">
            <div className="text-2xl font-bold text-dark">{filtered.filter((i) => i.payment_status === "paid").length}</div>
            <div className="text-xs text-gray-500 uppercase tracking-wider">Paid</div>
          </div>
          <div className="rounded-lg border border-gray-100 p-4">
            <div className="text-2xl font-bold text-dark">{filtered.filter((i) => i.payment_status !== "paid").length}</div>
            <div className="text-xs text-gray-500 uppercase tracking-wider">Outstanding</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 mb-4">
          <input className="input w-full sm:w-64" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search transaction, customer, description..." />
          <select className="input" value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}>
            <option value="">All Categories</option>
            {INCOME_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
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
                <th>Transaction ID</th><th>Source / Category</th><th>Customer</th><th className="text-right">Amount</th><th className="text-center">Method</th><th className="text-center">Status</th><th className="text-right">Date</th><th className="text-center">Type</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="8" className="py-8 text-center text-gray-500">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan="8" className="py-8 text-center text-gray-500">No income records found.</td></tr>
              ) : filtered.slice((page - 1) * limit, page * limit).map((it) => (
                <tr key={it.id} className="hover:bg-gray-50">
                  <td className="text-sm font-medium text-dark">{it.transaction_id}</td>
                  <td className="text-sm text-gray-700">{it.income_source} <span className="text-xs text-gray-400 block">({it.income_category || "-"})</span></td>
                  <td className="text-sm text-gray-600">{it.customer_name || "Walk-in"}</td>
                  <td className="text-sm font-medium text-dark text-right">{formatCurrency(it.amount)}</td>
                  <td className="text-center text-sm text-gray-600">{it.payment_method || "-"}</td>
                  <td className="text-center"><span className={`px-2 py-0.5 rounded text-xs font-medium ${badgeClass(it.payment_status)}`}>{it.payment_status}</span></td>
                  <td className="text-sm text-gray-500 text-right">{it.transaction_date ? new Date(it.transaction_date).toLocaleDateString() : "-"}</td>
                  <td className="text-center text-sm"><span className={`px-2 py-0.5 rounded text-xs ${it.transaction_type === "Manual" ? "bg-yellow-50 text-yellow-700" : "bg-blue-50 text-blue-700"}`}>{it.transaction_type}</span></td>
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
              <h2 className="text-xl font-bold text-dark">Record Manual Income</h2>
              <button type="button" onClick={() => setOpen(false)} className="text-gray-400 hover:text-dark"><X size={22} /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="label block">Income Title</label>
                <input className="input" required value={form.income_title} onChange={(e) => setForm({ ...form, income_title: e.target.value })} />
              </div>
              <div>
                <label className="label block">Category</label>
                <select className="input" required value={form.income_category} onChange={(e) => setForm({ ...form, income_category: e.target.value })}>
                  {INCOME_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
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
                <label className="label block">Received From</label>
                <input className="input" value={form.received_from} onChange={(e) => setForm({ ...form, received_from: e.target.value })} />
              </div>
              <div>
                <label className="label block">Transaction Date</label>
                <input className="input" type="date" required value={form.transaction_date} onChange={(e) => setForm({ ...form, transaction_date: e.target.value })} />
              </div>
              <div>
                <label className="label block">Reference Number (optional)</label>
                <input className="input" value={form.reference_number} onChange={(e) => setForm({ ...form, reference_number: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="label block">Notes</label>
                <textarea className="input" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 rounded border border-gray-200 text-sm text-gray-700 hover:bg-gray-50">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary px-4 py-2 text-sm disabled:opacity-50">{saving ? "Saving..." : "Record Income"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminIncome;

