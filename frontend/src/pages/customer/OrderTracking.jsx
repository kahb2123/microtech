import { useState } from "react";
import { Link } from "react-router-dom";
import API from "../../services/api";
import { Search, Truck, Clock, Phone, HelpCircle } from "lucide-react";
import PageHero from "../../components/PageHero";

const OrderTracking = () => {
  const [query, setQuery] = useState({ orderNumber: "", phone: "" });
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const statuses = ["Pending", "Confirmed", "Processing", "Ready for Pickup", "Out for Delivery", "Completed", "Cancelled"];

  const statusColor = (status) => {
    const map = {
      Pending: "bg-[#19384B]/50 text-[#A9B9C7] border border-[#19384B]",
      Confirmed: "bg-[#079FE8]/20 text-[#079FE8] border border-[#079FE8]/30",
      Processing: "bg-[#087DC5]/20 text-[#087DC5] border border-[#087DC5]/30",
      "Ready for Pickup": "bg-[#32B9FF]/20 text-[#32B9FF] border border-[#32B9FF]/30",
      "Out for Delivery": "bg-[#32B9FF]/20 text-[#32B9FF] border border-[#32B9FF]/30",
      Completed: "bg-[#32B9FF]/20 text-[#32B9FF] border border-[#32B9FF]/30",
      Cancelled: "bg-red-900/20 text-red-400 border border-red-500/30",
    };
    return map[status] || map.Pending;
  };

  const handleTrack = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await API.get(`/orders/track/${query.orderNumber}`, { params: { phone: query.phone } });
      setOrder(res.data.data);
    } catch (err) {
      setError("Order not found. Please check your order number and phone number.");
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageHero
        title="Track Your Order"
        subtitle="Enter your order number and phone number to check the delivery status."
        actions={<Link to="/products" className="shrink-0 text-sm font-medium text-white hover:text-[#32B9FF]">Shop More →</Link>}
      />

      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-[#102536] rounded-xl border border-[#19384B] p-8">
          <h2 className="text-2xl font-bold text-white mb-6">Track Your Order</h2>
          <p className="text-[#A9B9C7] mb-6">Enter your order number and phone number to check the status of your order.</p>
          <form onSubmit={handleTrack} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Order Number</label>
              <input className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={query.orderNumber} onChange={(e) => setQuery({ ...query, orderNumber: e.target.value })} placeholder="MT123456789" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Phone Number</label>
              <input className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={query.phone} onChange={(e) => setQuery({ ...query, phone: e.target.value })} placeholder="09xx xxx xxx" required />
            </div>
            <button type="submit" disabled={loading} className="w-full py-3 rounded-xl font-semibold text-white bg-[#079FE8] hover:bg-[#32B9FF] transition-colors">
              {loading ? "Tracking..." : "Track Order"}
            </button>
          </form>
          {error && <div className="mt-4 p-3 rounded-xl bg-red-900/20 border border-red-500/30 text-red-400 text-sm">{error}</div>}
        </div>

        {order && (
          <div className="mt-8 bg-[#102536] rounded-xl border border-[#19384B] p-6">
            <h3 className="font-semibold text-white mb-3">Order #{order.order_number}</h3>
            <div className="flex items-center gap-2 text-sm mb-4">
              <span className={`px-2 py-1 rounded text-xs font-medium ${statusColor(order.status)}`}>{order.status}</span>
              <span className="text-[#A9B9C7]">• Placed {new Date(order.created_at).toLocaleDateString()}</span>
            </div>
            <div className="space-y-3 mb-6 text-sm">
              <div className="flex justify-between"><span className="text-[#A9B9C7]">Customer</span><span className="font-medium text-white">{order.customer_name}</span></div>
              <div className="flex justify-between"><span className="text-[#A9B9C7]">Phone</span><span className="font-medium text-white">{order.customer_phone}</span></div>
              <div className="flex justify-between"><span className="text-[#A9B9C7]">Total</span><span className="font-bold text-white">Br {Number(order.total_amount).toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-[#A9B9C7]">Payment</span><span className="font-medium text-white">{order.payment_status}</span></div>
            </div>
            <div className="border border-[#19384B] rounded-lg p-4">
              <h4 className="text-sm font-semibold text-white mb-3">Order Status Timeline</h4>
              <div className="space-y-4">
                {statuses.map((s, i) => {
                  const active = statuses.indexOf(order.status) >= i;
                  const completed = statuses.indexOf(order.status) === i;
                  return (
                    <div key={s} className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold ${completed ? 'bg-[#079FE8] text-white' : active ? 'bg-[#19384B] text-[#A9B9C7]' : 'bg-[#0B1D2B] text-[#19384B]'}`}>
                        {completed ? <Clock size={14} /> : i + 1}
                      </div>
                      <div className={`text-sm ${active ? 'font-medium text-white' : 'text-[#19384B]'}`}>{s}</div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="mt-6 flex items-center gap-3">
              <HelpCircle size={16} className="text-[#32B9FF]" />
              <span className="text-sm text-[#A9B9C7]">Need help? Call us at <a href="tel:0921778272" className="text-[#079FE8] font-medium hover:text-[#32B9FF]">0921778272</a></span>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default OrderTracking;
