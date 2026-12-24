import { useEffect, useState } from "react";
import LocalizedText from "../components/LocalizedText";
import API from "../services/api";
import { CalendarDays, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { formatCurrency, badgeClass } from "../utils/badge";

const pageSize = 20;

const toLocalDateInput = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const shiftDate = (value, days) => {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + days);
  return toLocalDateInput(date);
};

const MySales = () => {
  const today = toLocalDateInput(new Date());
  const [period, setPeriod] = useState("daily");
  const [reportDate, setReportDate] = useState(today);
  const [customFrom, setCustomFrom] = useState(today);
  const [customTo, setCustomTo] = useState(today);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [summary, setSummary] = useState(null);
  const [sales, setSales] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);

  const getDateRange = (selectedPeriod = period) => {
    if (selectedPeriod === "custom") {
      if (!customFrom || !customTo || customFrom > customTo) return null;
      return { from: customFrom, to: customTo };
    }
    if (!reportDate) return null;
    if (selectedPeriod === "daily") return { from: reportDate, to: reportDate };
    if (selectedPeriod === "weekly") return { from: shiftDate(reportDate, -6), to: reportDate };
    return { from: `${reportDate.slice(0, 7)}-01`, to: reportDate };
  };

  const load = async (targetPage = 1, selectedPeriod = period) => {
    const dateRange = getDateRange(selectedPeriod);
    if (!dateRange) {
      setError("Choose a valid date range.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const salesParams = {
        ...dateRange,
        page: targetPage,
        limit: pageSize,
        search: search.trim() || undefined,
        payment_status: status || undefined,
      };
      const [summaryResponse, salesResponse] = await Promise.all([
        API.get("/pos/my-sales-summary", { params: dateRange }),
        API.get("/pos/my-sales", { params: salesParams }),
      ]);
      const report = summaryResponse.data?.data?.data || summaryResponse.data?.data || summaryResponse.data;
      const result = salesResponse.data?.data?.data || salesResponse.data?.data || salesResponse.data;
      const rows = Array.isArray(result?.data)
        ? result.data
        : Array.isArray(result) ? result : [];

      setSummary(report);
      setSales(rows);
      setTotal(Number(result?.total ?? rows.length));
      setPage(targetPage);
    } catch (loadError) {
      setSummary(null);
      setSales([]);
      setTotal(0);
      setError(loadError.response?.data?.message || "Failed to load your sales report.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(1);
  }, []);

  const openSale = async (sale) => {
    try {
      const response = await API.get(`/pos/receipt/${sale.id}`);
      setSelected(response.data?.data?.data || response.data?.data || response.data);
    } catch (loadError) {
      setError(loadError.response?.data?.message || "Failed to load sale details.");
    }
  };

  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-dark"><LocalizedText>My Sales Report</LocalizedText></h1>
      </div>

      <div className="mb-5 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
          <label className="text-sm text-gray-600">
            Report period
            <select
              className="input mt-1 w-full"
              value={period}
              disabled={loading}
              onChange={(event) => {
                const nextPeriod = event.target.value;
                setPeriod(nextPeriod);
                if (nextPeriod !== "custom") load(1, nextPeriod);
              }}
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="custom">Custom date range</option>
            </select>
          </label>

          {period === "custom" ? (
            <>
              <label className="text-sm text-gray-600">
                Start date
                <input type="date" className="input mt-1 w-full" value={customFrom} onChange={(event) => setCustomFrom(event.target.value)} />
              </label>
              <label className="text-sm text-gray-600">
                End date
                <input type="date" className="input mt-1 w-full" value={customTo} onChange={(event) => setCustomTo(event.target.value)} />
              </label>
            </>
          ) : (
            <label className="text-sm text-gray-600">
              {period === "daily" ? "Sales date" : "Through date"}
              <input type="date" className="input mt-1 w-full" value={reportDate} onChange={(event) => setReportDate(event.target.value)} />
            </label>
          )}

          <label className="text-sm text-gray-600">
            Search sales
            <span className="relative mt-1 block">
              <Search size={16} className="absolute left-3 top-3 text-gray-400" />
              <input className="input w-full pl-10" placeholder="Sale #, customer, phone" value={search} onChange={(event) => setSearch(event.target.value)} />
            </span>
          </label>

          <label className="text-sm text-gray-600">
            Payment status
            <select className="input mt-1 w-full" value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All statuses</option>
              <option>Paid</option>
              <option>Partially Paid</option>
              <option>Unpaid</option>
            </select>
          </label>

          <button type="button" onClick={() => load(1)} disabled={loading} className="btn-primary flex items-center justify-center gap-2 px-4 py-2 disabled:opacity-50">
            <CalendarDays size={16} /> Apply
          </button>
        </div>
        {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      </div>

      {summary && (
        <>
          <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[
              ["Sales", summary.sales_count],
              ["Total sales", formatCurrency(summary.total_sales)],
              ["Total paid", formatCurrency(summary.total_paid)],
              ["Outstanding balance", formatCurrency(summary.total_balance)],
              ["Cost of goods", formatCurrency(summary.cogs)],
              ["Gross profit", formatCurrency(summary.gross_profit)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
                <div className="text-sm text-gray-500">{label}</div>
                <div className="mt-1 text-xl font-bold text-dark">{value ?? 0}</div>
              </div>
            ))}
          </div>

          <div className="mb-5 grid gap-5 xl:grid-cols-2">
            <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
              <div className="border-b border-gray-100 p-4 font-semibold text-dark">Daily breakdown</div>
              <div className="overflow-x-auto">
                <table className="table">
                  <thead><tr><th>Date</th><th className="text-center">Sales</th><th className="text-right">Total</th><th className="text-right">Paid</th><th className="text-right">Profit</th></tr></thead>
                  <tbody>
                    {(summary.daily_breakdown || []).length === 0 ? (
                      <tr><td colSpan="5" className="py-6 text-center text-gray-500">No sales in this period</td></tr>
                    ) : summary.daily_breakdown.map((day) => (
                      <tr key={day.date}>
                        <td>{day.date}</td>
                        <td className="text-center">{day.sales_count}</td>
                        <td className="text-right">{formatCurrency(day.total_sales)}</td>
                        <td className="text-right">{formatCurrency(day.total_paid)}</td>
                        <td className="text-right">{formatCurrency(day.gross_profit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
              <div className="border-b border-gray-100 p-4 font-semibold text-dark">Payments by method</div>
              <div className="overflow-x-auto">
                <table className="table">
                  <thead><tr><th>Method</th><th className="text-center">Sales</th><th className="text-right">Paid</th></tr></thead>
                  <tbody>
                    {(summary.by_payment_method || []).length === 0 ? (
                      <tr><td colSpan="3" className="py-6 text-center text-gray-500">No payments in this period</td></tr>
                    ) : summary.by_payment_method.map((method) => (
                      <tr key={method.payment_method || "unspecified"}>
                        <td>{method.payment_method || "—"}</td>
                        <td className="text-center">{method.count}</td>
                        <td className="text-right">{formatCurrency(method.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 p-4">
          <h2 className="font-semibold text-dark">Sales history</h2>
          <span className="text-sm text-gray-500">{total} records · {summary?.start_date} – {summary?.end_date}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>Sale #</th><th>Customer</th><th className="text-right">Total</th><th className="text-right">Paid</th><th className="text-center">Payment</th><th>Date</th><th className="text-right">Action</th></tr></thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" className="py-8 text-center text-gray-500">Loading sales...</td></tr>
              ) : sales.length === 0 ? (
                <tr><td colSpan="7" className="py-8 text-center text-gray-500">No sales found for this period.</td></tr>
              ) : sales.map((sale) => (
                <tr key={sale.id} className="hover:bg-gray-50">
                  <td className="text-sm font-medium text-dark">{sale.display_sale_number || sale.sale_number}</td>
                  <td className="text-sm text-gray-700">{sale.customer_name || "Walk-in"}</td>
                  <td className="text-right text-sm font-medium text-dark">{formatCurrency(sale.total_amount)}</td>
                  <td className="text-right text-sm text-gray-500">{formatCurrency(sale.amount_paid)}</td>
                  <td className="text-center text-sm"><span className={`rounded px-2 py-0.5 text-xs font-medium ${badgeClass(sale.payment_status)}`}>{sale.payment_status}</span></td>
                  <td className="text-sm text-gray-500">{new Date(sale.created_at).toLocaleString()}</td>
                  <td className="text-right"><button type="button" onClick={() => openSale(sale)} className="text-sm text-primary hover:underline">View</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-gray-100 px-4 py-3">
          <span className="text-sm text-gray-500">
            {total === 0 ? "0 records" : `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} of ${total}`}
          </span>
          <div className="flex gap-2">
            <button type="button" onClick={() => load(page - 1)} disabled={loading || page <= 1} className="rounded border px-3 py-1.5 text-sm disabled:opacity-40">
              <ChevronLeft size={16} />
            </button>
            <span className="px-2 py-1.5 text-sm text-gray-600">Page {page} of {pageCount}</span>
            <button type="button" onClick={() => load(page + 1)} disabled={loading || page >= pageCount} className="rounded border px-3 py-1.5 text-sm disabled:opacity-40">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-dark">Sale Details</h3>
              <button type="button" onClick={() => setSelected(null)} aria-label="Close sale details" className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="mb-3 space-y-1 text-sm">
              <div><span className="text-gray-500">Sale #:</span> {selected.sale?.display_sale_number || selected.sale?.sale_number}</div>
              <div><span className="text-gray-500">Customer:</span> {selected.sale?.customer_name || "Walk-in"}</div>
              <div><span className="text-gray-500">Total:</span> {formatCurrency(selected.sale?.total_amount)}</div>
              <div><span className="text-gray-500">Paid:</span> {formatCurrency(selected.sale?.amount_paid)}</div>
              <div><span className="text-gray-500">Balance:</span> {formatCurrency(selected.sale?.remaining_balance)}</div>
              <div><span className="text-gray-500">Status:</span> {selected.sale?.payment_status}</div>
            </div>
            <table className="w-full text-xs">
              <thead><tr className="border-b"><th className="py-1 text-left">Item</th><th className="text-center">Qty</th><th className="text-right">Unit</th><th className="text-right">Subtotal</th></tr></thead>
              <tbody>
                {(selected.items || []).map((item) => (
                  <tr key={item.id} className="border-b">
                    <td className="py-1">{item.name}</td>
                    <td className="text-center">{item.quantity}</td>
                    <td className="text-right">{formatCurrency(item.unit_price)}</td>
                    <td className="text-right">{formatCurrency(item.total_price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-4 flex justify-end">
              <button type="button" onClick={() => setSelected(null)} className="rounded-lg px-4 py-2 text-gray-600 hover:bg-gray-100">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MySales;
