import { useState, useEffect } from "react";
import LocalizedText from "../components/LocalizedText";
import API from "../services/api";
import { CalendarDays, Search } from "lucide-react";
import { formatCurrency, badgeClass } from "../utils/badge";

const getBusinessToday = () => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Addis_Ababa",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
};

const shiftDate = (value, days) => {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + days);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

const AdminSales = () => {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState("today");
  const [customFrom, setCustomFrom] = useState(getBusinessToday);
  const [customTo, setCustomTo] = useState(getBusinessToday);
  const today = getBusinessToday();
  const dateRangeLabel = period === "today"
    ? today
    : period === "week"
      ? `${shiftDate(today, -6)} – ${today}`
      : period === "month"
        ? `${today.slice(0, 7)}-01 – ${today}`
        : `${customFrom || "—"} – ${customTo || "—"}`;

  useEffect(() => {
    const today = getBusinessToday();
    let from = today;
    let to = today;
    if (period === "week") from = shiftDate(today, -6);
    if (period === "month") from = `${today.slice(0, 7)}-01`;
    if (period === "custom") {
      from = customFrom;
      to = customTo;
      if (!from || !to || from > to) {
        setSales([]);
        setLoadError("Choose a valid date range.");
        setLoading(false);
        return undefined;
      }
    }

    const params = new URLSearchParams();
    params.set("from", from);
    params.set("to", to);
    if (search.trim()) params.set("search", search.trim());

    let active = true;
    setLoading(true);
    setLoadError("");
    API.get(`/sales?${params}`)
      .then((response) => {
        if (!active) return;
        const data = response.data.data?.data || response.data.data || response.data || [];
        setSales(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (active) setLoadError(err.response?.data?.message || "Could not load sales.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [period, customFrom, customTo, search]);

  return (
    <div className="p-4 sm:p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-dark"><LocalizedText>Sales</LocalizedText></h1>
      </div>
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex flex-wrap items-end gap-3 border-b border-gray-100 p-4">
          <label className="text-sm text-gray-600">
            Date range
            <select className="input mt-1 min-w-40" value={period} onChange={(event) => setPeriod(event.target.value)}>
              <option value="today">Today</option>
              <option value="week">Weekly (last 7 days)</option>
              <option value="month">Monthly (this month)</option>
              <option value="custom">Custom range</option>
            </select>
          </label>
          {period === "custom" && (
            <>
              <label className="text-sm text-gray-600">
                From
                <input type="date" className="input mt-1" value={customFrom} onChange={(event) => setCustomFrom(event.target.value)} />
              </label>
              <label className="text-sm text-gray-600">
                To
                <input type="date" className="input mt-1" value={customTo} onChange={(event) => setCustomTo(event.target.value)} />
              </label>
            </>
          )}
          <label className="relative block min-w-52 flex-1 text-sm text-gray-600">
            Search sales
            <span className="relative mt-1 block">
              <Search size={16} className="absolute left-3 top-3 text-gray-400" />
              <input className="input w-full pl-10" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Sale #, customer, product..." />
            </span>
          </label>
          <div className="flex items-center gap-2 pb-2 text-sm text-gray-500">
            <CalendarDays size={16} /> {dateRangeLabel}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>Sale #</th><th>Customer</th><th>Product Name</th><th className="text-right">Total</th><th className="text-right">COGS</th><th className="text-right">Paid</th><th className="text-center">Payment</th><th className="text-right">Date</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan="8" className="py-8 text-center text-gray-500">Loading...</td></tr> : loadError ? (
                <tr><td colSpan="8" className="py-8 text-center text-red-600">{loadError}</td></tr>
              ) : sales.length === 0 ? (
                <tr><td colSpan="8" className="py-8 text-center text-gray-500">No sales found for this period.</td></tr>
              ) : sales.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50">
                  <td className="text-sm font-medium text-dark">{s.display_sale_number || s.sale_number}</td>
                  <td className="text-sm text-gray-700">{s.first_name && s.last_name ? `${s.first_name} ${s.last_name}` : "Walk-in"}</td>
                  <td className="text-sm text-gray-700">{s.product_names || "-"}</td>
                  <td className="text-sm font-medium text-dark text-right">{formatCurrency(s.total_amount)}</td>
                  <td className="text-sm text-gray-500 text-right">{formatCurrency(s.cogs)}</td>
                  <td className="text-sm text-gray-500 text-right">{formatCurrency(s.amount_paid)}</td>
                  <td className="text-center text-sm"><span className={`px-2 py-0.5 rounded text-xs font-medium ${badgeClass(s.payment_status)}`}>{s.payment_status}</span></td>
                  <td className="text-sm text-gray-500 text-right">{new Date(s.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminSales;


