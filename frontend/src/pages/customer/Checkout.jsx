import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../../services/api";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Hero from "../../components/Hero";
import { ChevronLeft, Phone, Mail, Home, MapPin, CreditCard } from "lucide-react";
import { useCart } from "../../hooks/useCart";
import { toast } from "react-hot-toast";

const Checkout = () => {
  const navigate = useNavigate();
  const { items, subtotal } = useCart();
  const [form, setForm] = useState({ full_name: "", phone: "", email: "", address: "", city: "", notes: "" });
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.full_name || !form.phone || !form.address || !form.city) return toast.error("Please fill all required fields");
    if (items.length === 0) return toast.error("Cart is empty");
    setLoading(true);
    try {
      await API.post("/orders", {
        customer_name: form.full_name,
        customer_phone: form.phone,
        customer_email: form.email,
        delivery_address: form.address,
        city: form.city,
        order_notes: form.notes,
        payment_method: paymentMethod,
        items: items.map((i) => ({ product_id: i.id, quantity: i.quantity })),
        delivery_fee: 0,
        discount: 0,
      });
      toast.success("Order placed successfully!");
      window.cartClear = () => {};
      setTimeout(() => { navigate("/order-tracking"); }, 800);
    } catch (err) {
      toast.error("Failed to place order");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-light">
      <Navbar />
      <Hero
        title="Checkout"
        subtitle="Enter your delivery details and complete your purchase."
        buttons={[
          { label: "Back to Cart", to: "/cart", primary: false },
        ]}
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center gap-2 mb-6">
          <Link to="/cart" className="text-primary font-medium hover:text-secondary"><ChevronLeft size={16} /> Back to Cart</Link>
          <span className="text-gray-300">/</span>
          <span className="text-dark font-medium">Checkout</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <h2 className="text-xl font-bold text-dark mb-4 flex items-center gap-2"><Phone size={20} className="text-primary" /> Customer Information</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Full Name *</label>
                    <input className="input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="John Doe" required />
                  </div>
                  <div>
                    <label className="label">Phone Number *</label>
                    <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="09xx xxx xxx" required />
                  </div>
                </div>
                <div>
                  <label className="label">Email (optional)</label>
                  <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="john@example.com" />
                </div>
                <div>
                  <label className="label">Delivery Address *</label>
                  <input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Megenagna, ..." required />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">City *</label>
                    <input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Addis Ababa" required />
                  </div>
                  <div>
                    <label className="label">Order Notes</label>
                    <textarea className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows="2" placeholder="Any special instructions" />
                  </div>
                </div>
                <h3 className="text-sm font-semibold text-dark mt-6 mb-3 flex items-center gap-2"><CreditCard size={18} className="text-primary" /> Payment Method</h3>
                <div className="space-y-2">
                  {["Cash", "Telebirr", "CBE Birr", "Bank Transfer"].map((method) => (
                    <label key={method} className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:border-primary cursor-pointer transition-colors">
                      <input type="radio" name="payment" value={method} checked={paymentMethod === method} onChange={(e) => setPaymentMethod(e.target.value)} className="text-primary" />
                      <span className="text-sm text-dark">{method}</span>
                    </label>
                  ))}
                </div>
                <button type="submit" disabled={loading} className="w-full btn-primary py-3 font-semibold">
                  {loading ? "Placing Order..." : "Confirm & Place Order"}
                </button>
              </form>
            </div>
          </div>
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm sticky top-24">
              <h3 className="font-semibold text-dark mb-4">Order Summary ({items.reduce((s, i) => s + i.quantity, 0)} items)</h3>
              <div className="space-y-3 mb-6">
                {items.map((i) => (
                  <div key={i.id} className="flex justify-between items-start text-sm">
                    <div className="flex-1">
                      <div className="font-medium text-dark line-clamp-1">{i.name}</div>
                      <div className="text-xs text-gray-500">Qty: {i.quantity}</div>
                    </div>
                    <span className="font-medium text-dark">Br {Number(i.selling_price || i.price).toLocaleString()}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-gray-100 pt-4 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-gray-500">Subtotal</span><span className="font-medium text-dark">Br {subtotal.toLocaleString()}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Delivery fee</span><span className="font-medium text-dark">Br 0</span></div>
              </div>
              <div className="mt-4 flex justify-between text-lg font-bold text-dark border-t border-gray-100 pt-3">
                <span>Total</span>
                <span>Br {subtotal.toLocaleString()}</span>
              </div>
              <p className="text-xs text-gray-400 mt-4">Stock is reserved when your order is confirmed by our team.</p>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Checkout;

