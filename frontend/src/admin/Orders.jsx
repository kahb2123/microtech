import { useState, useEffect } from "react";
import API from "../services/api";
import { Search, ChevronRight } from "lucide-react";
import { badgeClass } from "../utils/badge";

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(() => new URLSearchParams(window.location.search).get("search") || "");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter) params.set("status", statusFilter);
    API.get(`/orders?${params}`).then((r) => { setOrders(r.data.data?.data || r.data.data || r.data || []); setLoading(false); });
  }, [search, statusFilter]);

  const updateStatus = async (id, status) => {
    await API.put(`/orders/${id}/status`, { status });
    API.get("/orders").then((r) => setOrders(r.data.data?.data || r.data.data || r.data || []));
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-dark">Orders</h1>
      </div>
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <input className="input w-full sm:w-64" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search orders..." />
          <select className="input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            <option>Pending</option><option>Confirmed</option><option>Processing</option><option>Ready for Pickup</option><option>Out for Delivery</option><option>Completed</option><option>Cancelled</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>Order #</th><th>Customer</th><th>Phone</th><th className="text-right">Total</th><th className="text-center">Status</th><th className="text-center">Payment</th><th className="text-right">Action</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan="7" className="text-center py-8 text-gray-500">Loading...</td></tr> : orders.map((o) => (
                <tr key={o.id} className="hover:bg-gray-50">
                  <td className="text-sm font-medium text-dark">{o.order_number}</td>
                  <td className="text-sm text-gray-700">{o.customer_name}</td>
                  <td className="text-sm text-gray-500">{o.customer_phone}</td>
                  <td className="text-sm font-medium text-dark text-right">Br {Number(o.total_amount).toLocaleString()}</td>
                  <td className="text-center text-sm"><span className={`px-2 py-0.5 rounded text-xs font-medium ${badgeClass(o.status)}`}>{o.status}</span></td>
                  <td className="text-center text-sm"><span className={`px-2 py-0.5 rounded text-xs font-medium ${badgeClass(o.payment_status)}`}>{o.payment_status}</span></td>
                  <td className="text-sm text-right">
                    <select className="input input-xs border border-gray-200 text-xs" value={o.status} onChange={(e) => updateStatus(o.id, e.target.value)}>
                      <option>Pending</option><option>Confirmed</option><option>Processing</option><option>Ready for Pickup</option><option>Out for Delivery</option><option>Completed</option><option>Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminOrders;


