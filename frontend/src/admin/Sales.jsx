import { useState, useEffect } from "react";
import LocalizedText from "../components/LocalizedText";
import API from "../services/api";
import { Search, ChevronRight } from "lucide-react";
import { formatCurrency, badgeClass } from "../utils/badge";

const AdminSales = () => {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    API.get(`/sales?${params}`).then((r) => { setSales(r.data.data?.data || r.data.data || r.data || []); setLoading(false); });
  }, [search]);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-dark"><LocalizedText>Sales</LocalizedText></h1>
      </div>
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100">
          <input className="input w-64" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search sales..." />
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>Sale #</th><th>Customer</th><th>Product Name</th><th className="text-right">Total</th><th className="text-right">COGS</th><th className="text-right">Paid</th><th className="text-center">Payment</th><th className="text-right">Date</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan="8" className="text-center py-8 text-gray-500">Loading...</td></tr> : sales.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50">
                  <td className="text-sm font-medium text-dark">{s.sale_number}</td>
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


