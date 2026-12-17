import { useState } from "react";
import { Link } from "react-router-dom";
import API from "../../services/api";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Hero from "../../components/Hero";
import { Search, Truck, Clock, Phone, HelpCircle } from "lucide-react";
import { badgeClass } from "../../utils/badge";

const OrderTracking = () => {
  const [query, setQuery] = useState({ orderNumber: "", phone: "" });
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const statuses = ["Pending", "Confirmed", "Processing", "Ready for Pickup", "Out for Delivery", "Completed", "Cancelled"];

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
    <div className="min-h-screen bg-light">
      <Navbar />
      <Hero
        title="Track Your Order"
        subtitle="Enter your order number and phone number to check the delivery status."
        buttons={[
          { label: "Shop More", to: "/products", primary: false },
        ]}
      />
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-xl border border-gray-100 p-8 shadow-sm">
          <h2 className="text-2xl font-bold text-dark mb-6">Track Your Order</h2>
          <p className="text-gray-600 mb-6">Enter your order number and phone number to check the status of your order.</p>
          <form onSubmit={handleTrack} className="space-y-4">
            <div>
              <label className="label">Order Number</label>
              <input className="input" value={query.orderNumber} onChange={(e) => setQuery({ ...query, orderNumber: e.target.value })} placeholder="MT123456789" required />
            </div>
            <div>
              <label className="label">Phone Number</label>
              <input className="input" value={query.phone} onChange={(e) => setQuery({ ...query, phone: e.target.value })} placeholder="09xx xxx xxx" required />
            </div>
            <button type="submit" disabled={loading} className="w-full btn-primary py-3">
              {loading ? "Tracking..." : "Track Order"}
            </button>
          </form>
          {error && <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-100 text-red-700 text-sm">{error}</div>}
        </div>

        {order && (
          <div className="mt-8 bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
            <h3 className="font-semibold text-dark mb-3">Order #{order.order_number}</h3>
            <div className="flex items-center gap-2 text-sm mb-4">
              <span className={`px-2 py-1 rounded text-xs font-medium ${badgeClass(order.status)}`}>{order.status}</span>
              <span className="text-gray-500">• Placed {new Date(order.created_at).toLocaleDateString()}</span>
            </div>
            <div className="space-y-3 mb-6 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Customer</span><span className="font-medium">{order.customer_name}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Phone</span><span className="font-medium">{order.customer_phone}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Total</span><span className="font-bold text-dark">Br {Number(order.total_amount).toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Payment</span><span className="font-medium">{order.payment_status}</span></div>
            </div>
            <div className="border border-gray-100 rounded-lg p-4">
              <h4 className="text-sm font-semibold text-dark mb-3">Order Status Timeline</h4>
              <div className="space-y-4">
                {statuses.map((s, i) => {
                  const active = statuses.indexOf(order.status) >= i;
                  const completed = statuses.indexOf(order.status) === i;
                  return (
                    <div key={s} className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold ${completed ? 'bg-primary text-white' : active ? 'bg-secondary text-white' : 'bg-gray-100 text-gray-400'}`}>
                        {completed ? <Clock size={14} /> : i + 1}
                      </div>
                      <div className={`text-sm ${active ? 'font-medium text-dark' : 'text-gray-400'}`}>{s}</div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="mt-6 flex items-center gap-3">
              <HelpCircle size={16} className="text-primary" />
              <span className="text-sm text-gray-600">Need help? Call us at <a href="tel:0921778272" className="text-primary font-medium">0921778272</a></span>
            </div>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default OrderTracking;
