import { useState } from "react";
import { Link } from "react-router-dom";
import API from "../../services/api";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Hero from "../../components/Hero";
import { Trash2, ChevronLeft, CreditCard, Smartphone, Banknote } from "lucide-react";
import { useCart } from "../../hooks/useCart";
import { toast } from "react-hot-toast";
import ProductImage from "../../components/ProductImage";

const Cart = () => {
  const { items, remove, setQty, clear, subtotal } = useCart();
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (items.length === 0) return toast.error("Cart is empty");
    setCheckoutLoading(true);
    try {
      const orderItems = items.map((i) => ({ product_id: i.id, quantity: i.quantity }));
      await API.post("/orders", {
        customer_name: "Walk-in Customer",
        customer_phone: "",
        payment_method: "Cash",
        items: orderItems,
        delivery_fee: 0,
        discount: 0,
      });
      clear();
      toast.success("Order placed successfully");
      setTimeout(() => { window.location.href = "/"; }, 1000);
    } catch (err) {
      toast.error("Failed to place order");
      setCheckoutLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-light">
      <Navbar />
      <Hero
        title="Shopping Cart"
        subtitle="Review your selected items and proceed to checkout."
        buttons={[
          { label: "Continue Shopping", to: "/products", primary: false },
          { label: "Checkout", to: "/checkout", primary: true },
        ]}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <Link to="/products" className="flex items-center gap-2 text-primary font-medium hover:text-secondary">
            <ChevronLeft size={16} /> Continue Shopping
          </Link>
          <h2 className="text-2xl font-bold text-dark">Shopping Cart ({items.reduce((s, i) => s + i.quantity, 0)} items)</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-3">
            {items.length === 0 ? (
              <div className="text-center py-20">
                <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4 text-gray-400">
                  <ShoppingCart size={28} />
                </div>
                <h3 className="text-lg font-semibold text-dark">Your cart is empty</h3>
                <p className="text-gray-500">Add some products to get started.</p>
                <Link to="/products" className="btn-primary mt-4 inline-block">Start Shopping</Link>
              </div>
            ) : (
              <div className="space-y-4">
                {items.map((item) => (
                  <div key={item.id} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm flex gap-4">
                    <div className="w-20 h-20 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      {item.images?.[0] ? <ProductImage src={item.images[0].image_url} alt={item.name} className="w-full h-full object-cover rounded-lg" /> : <span className="text-gray-400 text-xs">Img</span>}
                    </div>
                    <div className="flex-1">
                      <Link to={`/products/${item.id}`} className="block">
                        <h3 className="font-semibold text-dark line-clamp-1">{item.name}</h3>
                      </Link>
                      <p className="text-sm text-gray-500">{item.brand}</p>
                      <p className="text-sm text-dark mt-1">Br {Number(item.selling_price || item.price).toLocaleString()} each</p>
                    </div>
                    <div className="flex items-end gap-2">
                      <div className="flex items-center gap-2 border border-gray-200 rounded-lg overflow-hidden">
                        <button onClick={() => setQty(item.id, item.quantity - 1)} className="w-8 h-8 bg-gray-50 flex items-center justify-center hover:bg-gray-100">-</button>
                        <span className="w-8 text-center">{item.quantity}</span>
                        <button onClick={() => setQty(item.id, item.quantity + 1)} className="w-8 h-8 bg-gray-50 flex items-center justify-center hover:bg-gray-100">+</button>
                      </div>
                      <button onClick={() => remove(item.id)} className="text-gray-400 hover:text-red-500">
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm sticky top-24">
              <div className="border-b border-gray-100 pb-4 mb-4">
                <div className="flex justify-between text-sm mb-1"><span className="text-gray-500">Subtotal</span><span className="font-medium text-dark">Br {subtotal.toLocaleString()}</span></div>
                <div className="flex justify-between text-sm mb-1"><span className="text-gray-500">Delivery fee</span><span className="font-medium text-dark">Br 0</span></div>
              </div>
              <div className="flex justify-between text-lg font-bold text-dark mb-6">
                <span>Total</span>
                <span>Br {subtotal.toLocaleString()}</span>
              </div>
              <form onSubmit={handleCheckout}>
                <button disabled={checkoutLoading || items.length === 0} className="w-full py-3 rounded-lg font-semibold transition-all disabled:opacity-60 bg-primary text-white hover:bg-secondary">
                  {checkoutLoading ? "Placing Order..." : "Proceed to Checkout"}
                </button>
                <div className="mt-3 space-y-2 text-xs text-gray-500">
                  <div className="flex items-center gap-2"><Banknote size={14} className="text-primary" /> Cash</div>
                  <div className="flex items-center gap-2"><Smartphone size={14} className="text-primary" /> Telebirr</div>
                  <div className="flex items-center gap-2"><CreditCard size={14} className="text-primary" /> CBE Birr</div>
                  <div className="flex items-center gap-2"><CreditCard size={14} className="text-primary" /> Bank Transfer</div>
                </div>
              </form>
              <p className="text-xs text-gray-400 mt-4">Payment methods configurable. Pay on delivery or via mobile banking.</p>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Cart;
