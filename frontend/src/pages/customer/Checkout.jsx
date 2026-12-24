import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../../services/api";
import { Phone, Mail, CreditCard } from "lucide-react";
import { useCart } from "../../hooks/useCart";
import { toast } from "react-hot-toast";
import PageHero from "../../components/PageHero";

const Checkout = () => {
  const navigate = useNavigate();
  const { items, subtotal, clear } = useCart();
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
      clear();
      toast.success("Order placed successfully!");
      setTimeout(() => { navigate("/order-tracking"); }, 800);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to place order");
      setLoading(false);
    }
  };

  return (
    <>
      <PageHero
        title="Checkout"
        subtitle="Enter your details to complete your order."
        actions={<Link to="/cart" className="shrink-0 text-sm font-medium text-white hover:text-[#32B9FF]">← Back to Cart</Link>}
      />
      <section className="bg-[#071521] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-[#102536] rounded-xl border border-[#19384B] p-6">
                <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2"><Phone size={20} className="text-[#32B9FF]" /> Customer Information</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Full Name *</label>
                      <input className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="John Doe" required />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Phone Number *</label>
                      <input className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="09xx xxx xxx" required />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Email (optional)</label>
                    <input className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="john@example.com" />
                  </div>
                  <p className="text-xs text-[#A9B9C7]">Your details will be saved in our customer register to process and track this order.</p>
                  <div>
                    <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Delivery Address *</label>
                    <input className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Megenagna, ..." required />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-[#A9B9C7] mb-1">City *</label>
                      <input className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Addis Ababa" required />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[#A9B9C7] mb-1">Order Notes</label>
                      <textarea className="w-full px-4 py-2 rounded-xl bg-[#0B1D2B] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows="2" placeholder="Any special instructions" />
                    </div>
                  </div>
                  <h3 className="text-sm font-semibold text-white mt-6 mb-3 flex items-center gap-2"><CreditCard size={18} className="text-[#32B9FF]" /> Payment Method</h3>
                  <div className="space-y-2">
                    {["Cash", "Telebirr", "CBE Birr", "Bank Transfer"].map((method) => (
                      <label key={method} className="flex items-center gap-3 p-3 rounded-xl border border-[#19384B] bg-[#0B1D2B]/50 hover:border-[#079FE8] cursor-pointer transition-colors group">
                        <input type="radio" name="payment" value={method} checked={paymentMethod === method} onChange={(e) => setPaymentMethod(e.target.value)} className="text-[#079FE8]" />
                        <span className="text-sm text-white group-hover:text-[#32B9FF] transition-colors">{method}</span>
                      </label>
                    ))}
                  </div>
                  <button type="submit" disabled={loading} className="w-full py-3 rounded-xl font-semibold text-white bg-[#079FE8] hover:bg-[#32B9FF] hover:shadow-[0_0_20px_rgba(7,159,232,0.4)] transition-all disabled:opacity-50">
                    {loading ? "Placing Order..." : "Confirm & Place Order"}
                  </button>
                </form>
              </div>
            </div>
            <div className="lg:col-span-1">
              <div className="bg-[#102536] rounded-xl border border-[#19384B] p-6 sticky top-24">
                <h3 className="font-semibold text-white mb-4">Order Summary ({items.reduce((s, i) => s + i.quantity, 0)} items)</h3>
                <div className="space-y-3 mb-6">
                  {items.map((i) => (
                    <div key={i.id} className="flex justify-between items-start text-sm">
                      <div className="flex-1">
                        <div className="font-medium text-white line-clamp-1">{i.name}</div>
                        <div className="text-xs text-[#A9B9C7]">Qty: {i.quantity}</div>
                      </div>
                      <span className="font-medium text-white">Br {Number(i.selling_price || i.price).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-[#19384B] pt-4 space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-[#A9B9C7]">Subtotal</span><span className="font-medium text-white">Br {subtotal.toLocaleString()}</span></div>
                  <div className="flex justify-between"><span className="text-[#A9B9C7]">Delivery fee</span><span className="font-medium text-white">Br 0</span></div>
                </div>
                <div className="mt-4 flex justify-between text-lg font-bold text-white border-t border-[#19384B] pt-3">
                  <span>Total</span>
                  <span>Br {subtotal.toLocaleString()}</span>
                </div>
                <p className="text-xs text-[#A9B9C7] mt-4">Stock is reserved when your order is confirmed by our team.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Checkout;
