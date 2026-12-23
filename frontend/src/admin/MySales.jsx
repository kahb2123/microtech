import { useState, useEffect } from "react";
import LocalizedText from "../components/LocalizedText";
import API from "../services/api";
import { Search, X } from "lucide-react";
import { formatCurrency, badgeClass } from "../utils/badge";

const MySales = () => {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState("");

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (status) params.set("payment_status", status);
    API.get(`/pos/my-sales?${params}`).then((r) => {
      const d = r.data.data?.data || r.data.data || r.data || [];
      setSales(Array.isArray(d) ? d : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const [selected, setSelected] = useState(null);
  const openSale = async (s) => {
    try {
      const res = await API.get(`/pos/receipt/${s.id}`);
      const d = res.data.data || res.data;
      setSelected(d);
    } catch (e) {
      alert("Failed to load sale details");
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-dark mb-4"><LocalizedText>My Sales History</LocalizedText></h1>
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 mb-4 flex flex-wrap gap-3 items-end">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-3 text-gray-400" />
          <input className="input pl-10 w-48" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <input type="date" className="input w-40" value={from} onChange={(e) => setFrom(e.target.value)} />
        <input type="date" className="input w-40" value={to} onChange={(e) => setTo(e.target.value)} />
        <select className="input w-40" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option>Paid</option>
          <option>Partially Paid</option>
          <option>Unpaid</option>
        </select>
        <button onClick={load} className="btn-primary px-4 py-2">Filter</button>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>Sale #</th><th>Customer</th><th className="text-right">Total</th><th className="text-right">Paid</th><th className="text-center">Payment</th><th className="text-right">Date</th><th className="text-right">Action</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan="7" className="text-center py-8 text-gray-500">Loading...</td></tr> :
                sales.length === 0 ? <tr><td colSpan="7" className="text-center py-8 text-gray-500">No sales found</td></tr> :
                sales.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50">
                    <td className="text-sm font-medium text-dark">{s.sale_number}</td>
                    <td className="text-sm text-gray-700">{s.customer_name || "Walk-in"}</td>
                    <td className="text-sm font-medium text-dark text-right">{formatCurrency(s.total_amount)}</td>
                    <td className="text-sm text-gray-500 text-right">{formatCurrency(s.amount_paid)}</td>
                    <td className="text-center text-sm"><span className={`px-2 py-0.5 rounded text-xs font-medium ${badgeClass(s.payment_status)}`}>{s.payment_status}</span></td>
                    <td className="text-sm text-gray-500 text-right">{new Date(s.created_at).toLocaleString()}</td>
                    <td className="text-right"><button onClick={() => openSale(s)} className="text-primary hover:underline text-sm">View</button></td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-dark">Sale Details</h3>
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="text-sm space-y-1 mb-3">
              <div><span className="text-gray-500">Sale #:</span> {selected.sale?.sale_number}</div>
              <div><span className="text-gray-500">Customer:</span> {selected.sale?.customer_name || "Walk-in"}</div>
              <div><span className="text-gray-500">Total:</span> {formatCurrency(selected.sale?.total_amount)}</div>
              <div><span className="text-gray-500">Paid:</span> {formatCurrency(selected.sale?.amount_paid)}</div>
              <div><span className="text-gray-500">Balance:</span> {formatCurrency(selected.sale?.remaining_balance)}</div>
              <div><span className="text-gray-500">Status:</span> {selected.sale?.payment_status}</div>
            </div>
            <table className="w-full text-xs">
              <thead><tr className="border-b"><th className="text-left py-1">Item</th><th className="text-center">Qty</th><th className="text-right">Unit</th><th className="text-right">Subtotal</th></tr></thead>
              <tbody>
                {(selected.items || []).map((it) => (
                  <tr key={it.id} className="border-b"><td className="py-1">{it.name}</td><td className="text-center">{it.quantity}</td><td className="text-right">{formatCurrency(it.unit_price)}</td><td className="text-right">{formatCurrency(it.total_price)}</td></tr>
                ))}
              </tbody>
            </table>
            <div className="flex justify-end mt-4">
              <button onClick={() => setSelected(null)} className="px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MySales;
