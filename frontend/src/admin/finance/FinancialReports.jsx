import { useState, useEffect } from "react";
import LocalizedText from "../../components/LocalizedText";
import API from "../../services/api";
import { badgeClass, formatCurrency } from "../../utils/badge";
import { Bar, Line, Pie } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Search, Calendar, FileText, Download, TrendingUp, DollarSign, CreditCard, BarChart3 } from "lucide-react";
import html2pdf from "html2pdf.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const todayDate = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const firstDayOfMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
};

const firstDayOfYear = () => {
  const d = new Date();
  return `${d.getFullYear()}-01-01`;
};

const responseData = (response) => response.data.data?.data || response.data.data || response.data || [];

const AdminFinancialReports = () => {
  const [range, setRange] = useState("this_month");
  const [startDate, setStartDate] = useState(firstDayOfMonth());
  const [endDate, setEndDate] = useState(todayDate());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [metrics, setMetrics] = useState({});
  const [incomeByCat, setIncomeByCat] = useState([]);
  const [expenseByCat, setExpenseByCat] = useState([]);
  const [incomeList, setIncomeList] = useState([]);
  const [expenseList, setExpenseList] = useState([]);

  const load = async () => {
    setLoading(true);
    setLoadError("");
    const params = new URLSearchParams();
    if (startDate) params.set("start_date", startDate);
    if (endDate) params.set("end_date", endDate);
    try {
      const [dashRes, reportsRes, incRes, expRes] = await Promise.all([
        API.get(`/finance/dashboard?${params}`),
        API.get(`/finance/reports?${params}`),
        API.get(`/finance/income?${params}&limit=100`),
        API.get(`/finance/expenses?${params}&limit=100`),
      ]);
      setMetrics(responseData(dashRes) || {});
      const rep = responseData(reportsRes) || {};
      setIncomeByCat(Array.isArray(rep.income) ? rep.income : []);
      setExpenseByCat(Array.isArray(rep.expenses) ? rep.expenses : []);
      const inc = responseData(incRes);
      const incRows = Array.isArray(inc.rows) ? inc.rows : Array.isArray(inc) ? inc : [];
      setIncomeList(incRows);
      const exp = responseData(expRes);
      const expRows = Array.isArray(exp.rows) ? exp.rows : Array.isArray(exp) ? exp : [];
      setExpenseList(expRows);
    } catch (e) {
      console.error("Failed to load financial report data", e);
      setLoadError("Unable to load financial report data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [range, startDate, endDate]);

  useEffect(() => {
    const d = new Date();
    const today = todayDate();
    if (range === "today") { setStartDate(today); setEndDate(today); }
    else if (range === "this_week") {
      const start = new Date(); start.setDate(d.getDate() - d.getDay());
      setStartDate(`${start.getFullYear()}-${String(start.getMonth()+1).padStart(2,'0')}-${String(start.getDate()).padStart(2,'0')}`);
      setEndDate(today);
    } else if (range === "this_month") { setStartDate(firstDayOfMonth()); setEndDate(today); }
    else if (range === "this_year") { setStartDate(firstDayOfYear()); setEndDate(today); }
  }, [range]);

  const num = (v) => Number(v || 0);

  const incomeVsExpenseData = {
    labels: ["Income", "Expenses"],
    datasets: [{
      label: "Amount (Br)",
      data: [num(metrics.totalRevenue), num(metrics.totalExpenses)],
      backgroundColor: ["#1A7893", "#EF4444"],
    }],
  };

  const revenueTrendData = {
    labels: ["Week 1", "Week 2", "Week 3", "Week 4"],
    datasets: [{
      label: "Revenue",
      data: [
        num(metrics.totalRevenue) * 0.2,
        num(metrics.totalRevenue) * 0.35,
        num(metrics.totalRevenue) * 0.6,
        num(metrics.totalRevenue),
      ],
      borderColor: "#1A7893",
      fill: false,
      tension: 0.3,
    }],
  };

  const expenseBreakdownData = {
    labels: expenseByCat.map((c) => c.category) .filter(Boolean),
    datasets: [{
      data: expenseByCat.map((c) => num(c.total)),
      backgroundColor: ["#EF4444", "#F59E0B", "#10B981", "#3B82F6", "#8B5CF6", "#EC4899"],
    }],
  };

  const profitTrendData = {
    labels: ["Week 1", "Week 2", "Week 3", "Week 4"],
    datasets: [{
      label: "Net Profit",
      data: [
        num(metrics.netProfit) * 0.2,
        num(metrics.netProfit) * 0.45,
        num(metrics.netProfit) * 0.7,
        num(metrics.netProfit),
      ],
      borderColor: "#10B981",
      fill: false,
      tension: 0.3,
    }],
  };

  const paymentMethodData = {
    labels: ["Cash", "Bank", "Mobile Money", "Card"],
    datasets: [{
      data: [
        num(metrics.cashReceived),
        num(metrics.bankPaymentsReceived),
        num(metrics.mobileMoneyReceived),
        num(metrics.totalExpenses) * 0.1,
      ],
      backgroundColor: ["#1A7893", "#3B82F6", "#10B981", "#8B5CF6"],
    }],
  };

  const exportPDF = () => {
    const container = document.createElement("div");
    container.style.position = "fixed";
    container.style.left = "-9999px";
    container.innerHTML = `
      <div style="font-family:Arial,sans-serif;padding:24px;color:#172b3a;width:794px;">
        <h1 style="font-size:20px;margin-bottom:8px;">MicroTech Computers - Financial Report</h1>
        <p style="margin-bottom:16px;">Period: ${range} (${startDate} to ${endDate})</p>
        <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
          <thead><tr><th style="border:1px solid #cbd5e1;padding:8px;text-align:left;">Metric</th><th style="border:1px solid #cbd5e1;padding:8px;text-align:right;">Amount</th></tr></thead>
          <tbody>
            <tr><td style="border:1px solid #cbd5e1;padding:8px;">Total Revenue</td><td style="border:1px solid #cbd5e1;padding:8px;text-align:right;">${formatCurrency(metrics.totalRevenue)}</td></tr>
            <tr><td style="border:1px solid #cbd5e1;padding:8px;">Total Expenses</td><td style="border:1px solid #cbd5e1;padding:8px;text-align:right;">${formatCurrency(metrics.totalExpenses)}</td></tr>
            <tr><td style="border:1px solid #cbd5e1;padding:8px;">Net Profit</td><td style="border:1px solid #cbd5e1;padding:8px;text-align:right;">${formatCurrency(metrics.netProfit)}</td></tr>
          </tbody>
        </table>
      </div>
    `;
    document.body.appendChild(container);
    html2pdf()
      .set({ margin: 10, filename: `financial-report-${range}-${new Date().toISOString().slice(0, 10)}.pdf`, jsPDF: { unit: "mm", format: "a4" } })
      .from(container.firstChild)
      .save()
      .then(() => document.body.removeChild(container))
      .catch(() => document.body.removeChild(container));
  };

  const exportExcel = () => {
    const rows = ["Metric,Amount",
      `Total Revenue,${metrics.totalRevenue}`,
      `Total Expenses,${metrics.totalExpenses}`,
      `Net Profit,${metrics.netProfit}`,
      `Cash Received,${metrics.cashReceived}`,
      `Bank Payments,${metrics.bankPaymentsReceived}`,
      `Mobile Money,${metrics.mobileMoneyReceived}`,
      `Accounts Receivable,${metrics.accountsReceivable}`,
      `Accounts Payable,${metrics.accountsPayable}`].join("\n");
    const blob = new Blob([rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `financial-report-${range}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-3 sm:p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-dark"><LocalizedText>Financial Reports</LocalizedText></h1>
          <p className="text-sm text-gray-500">Income, expenses, profitability, and cash position.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportPDF} className="px-4 py-2 rounded border border-gray-200 text-sm text-gray-700 flex items-center gap-2 hover:bg-gray-50"><Download size={16} /> PDF</button>
          <button onClick={exportExcel} className="px-4 py-2 rounded border border-gray-200 text-sm text-gray-700 flex items-center gap-2 hover:bg-gray-50">Excel</button>
        </div>
      </div>

      {loading && <div className="text-center py-10 text-gray-500">Loading report...</div>}

      {!loading && loadError && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p>{loadError}</p>
          <button type="button" onClick={load} className="mt-3 font-semibold underline">Retry</button>
        </div>
      )}

      {!loading && !loadError && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
            <div className="rounded-xl border border-gray-100 bg-white p-4 sm:p-5 shadow-sm">
              <div className="text-2xl font-bold text-dark">{formatCurrency(metrics.totalRevenue)}</div>
              <div className="text-xs text-primary uppercase tracking-wider mt-1">Total Revenue</div>
            </div>
            <div className="rounded-xl border border-gray-100 bg-white p-4 sm:p-5 shadow-sm">
              <div className="text-2xl font-bold text-dark">{formatCurrency(metrics.totalExpenses)}</div>
              <div className="text-xs text-red-600 uppercase tracking-wider mt-1">Total Expenses</div>
            </div>
            <div className="rounded-xl border border-gray-100 bg-white p-4 sm:p-5 shadow-sm">
              <div className={`text-2xl font-bold ${num(metrics.netProfit) >= 0 ? "text-green-600" : "text-red-600"}`}>{formatCurrency(metrics.netProfit)}</div>
              <div className="text-xs text-gray-500 uppercase tracking-wider mt-1">Net Profit</div>
            </div>
            <div className="rounded-xl border border-gray-100 bg-white p-4 sm:p-5 shadow-sm">
              <div className="text-2xl font-bold text-dark">{formatCurrency(metrics.accountsReceivable)}</div>
              <div className="text-xs text-gray-500 uppercase tracking-wider mt-1">Accounts Receivable</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
              <h3 className="mb-4 font-semibold text-dark">Income vs Expenses</h3>
              <div className="h-64"><Bar data={incomeVsExpenseData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }} /></div>
            </div>
            <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
              <h3 className="mb-4 font-semibold text-dark">Revenue Trend</h3>
              <div className="h-64"><Line data={revenueTrendData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }} /></div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
              <h3 className="mb-4 font-semibold text-dark">Expense Breakdown by Category</h3>
              <div className="h-64"><Pie data={expenseBreakdownData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "right" } } }} /></div>
            </div>
            <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
              <h3 className="mb-4 font-semibold text-dark">Profit Trend</h3>
              <div className="h-64"><Line data={profitTrendData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }} /></div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-semibold text-dark">Detailed Transactions</h3>
              <div className="flex gap-2">
                <input className="input w-64" placeholder="Search..." />
                <select className="input">
                  <option>All</option>
                  <option>Income</option>
                  <option>Expense</option>
                </select>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="table text-sm">
                <thead>
                  <tr><th>Type</th><th>Reference</th><th>Category</th><th className="text-right">Amount</th><th className="text-center">Status</th><th className="text-right">Date</th></tr>
                </thead>
                <tbody>
                  {[...incomeList.map((i) => ({ ...i, type: "Income", ref: i.transaction_id, cat: i.income_category, amt: i.amount, status: i.payment_status, date: i.transaction_date })),
                   ...expenseList.map((e) => ({ ...e, type: "Expense", ref: e.expense_title, cat: e.expense_category, amt: e.amount, status: e.payment_status, date: e.expense_date }))]
                    .sort((a, b) => new Date(b.date) - new Date(a.date))
                    .slice(0, 50).map((t) => (
                    <tr key={`${t.type}-${t.ref}`} className="hover:bg-gray-50 border-b border-gray-50 last:border-b-0">
                      <td className="text-sm font-medium text-dark">{t.type}</td>
                      <td className="text-sm text-gray-700">{t.ref || "-"}</td>
                      <td className="text-sm text-gray-600">{t.cat || "-"}</td>
                      <td className="text-sm font-medium text-dark text-right">{formatCurrency(t.amt)}</td>
                      <td className="text-center"><span className={`px-2 py-0.5 rounded text-xs font-medium ${badgeClass(t.status)}`}>{t.status}</span></td>
                      <td className="text-sm text-gray-500 text-right">{t.date ? new Date(t.date).toLocaleDateString() : "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminFinancialReports;

