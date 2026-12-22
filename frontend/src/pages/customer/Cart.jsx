import { Link, useNavigate } from "react-router-dom";
import ProductImage from "../../components/ProductImage";
import PageHero from "../../components/PageHero";
import { Trash2, ChevronLeft } from "lucide-react";
import { useCart } from "../../hooks/useCart";
import { toast } from "react-hot-toast";

const Cart = () => {
  const navigate = useNavigate();
  const { items, remove, setQty, subtotal } = useCart();

  return (
    <>
      <PageHero
        title={`Shopping Cart (${items.reduce((s, i) => s + i.quantity, 0)} items)`}
        actions={
          <Link to="/products" className="flex shrink-0 items-center gap-2 text-sm font-medium text-white hover:text-[#32B9FF]">
            <ChevronLeft size={16} /> Continue Shopping
          </Link>
        }
      />
      <section className="bg-[#071521] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <div className="lg:col-span-3">
              {items.length === 0 ? (
                <div className="text-center py-20">
                  <div className="w-16 h-16 rounded-full bg-[#102536] border border-[#19384B] flex items-center justify-center mx-auto mb-4 text-[#A9B9C7]">
                    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="5" r="1"/><path d="M21 12a9 9 0 0 1-9 9m9-9a9 9 0 0 0-9-9"/><path d="M21 12a9 9 0 0 1-9 9m9-9a9 9 0 0 0-9-9"/><line x1="12" y1="7" x2="12" y2="12"/><line x1="12" y1="17" x2="12" y2="12"/></svg>
                  </div>
                  <h3 className="text-lg font-semibold text-white">Your cart is empty</h3>
                  <p className="text-[#A9B9C7]">Add some products to get started.</p>
                  <Link to="/products" className="mt-4 inline-block px-6 py-2.5 bg-[#079FE8] text-white rounded-xl font-medium hover:bg-[#32B9FF] transition-colors">Start Shopping</Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item) => (
                    <div key={item.id} className="bg-[#102536] rounded-xl border border-[#19384B] p-4 shadow-sm flex gap-4">
                      <div className="w-20 h-20 bg-[#0B1D2B] rounded-lg flex items-center justify-center flex-shrink-0 border border-[#19384B]">
                        {item.images?.[0] ? (
                          <ProductImage src={item.images[0].image_url} alt={item.name} className="w-full h-full object-contain rounded-lg" fit="contain" />
                        ) : (
                          <div className="w-8 h-8 rounded bg-[#079FE8]/20 flex items-center justify-center text-[#32B9FF]"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="5" r="1"/><path d="M21 12a9 9 0 0 1-9 9m9-9a9 9 0 0 0-9-9"/><path d="M21 12a9 9 0 0 1-9 9m9-9a9 9 0 0 0-9-9"/><line x1="12" y1="7" x2="12" y2="12"/><line x1="12" y1="17" x2="12" y2="12"/></svg></div>
                        )}
                      </div>
                      <div className="flex-1">
                        <Link to={`/products/${item.id}`} className="block">
                          <h3 className="font-semibold text-white line-clamp-1">{item.name}</h3>
                        </Link>
                        <p className="text-sm text-[#A9B9C7]">{item.brand}</p>
                        <p className="text-sm text-white mt-1">Br {Number(item.selling_price || item.price).toLocaleString()} each</p>
                      </div>
                      <div className="flex items-end gap-2">
                        <div className="flex items-center gap-2 border border-[#19384B] rounded-lg overflow-hidden bg-[#0B1D2B]">
                          <button onClick={() => setQty(item.id, item.quantity - 1)} className="w-8 h-8 bg-[#0B1D2B]/50 flex items-center justify-center text-[#A9B9C7] hover:text-white">-</button>
                          <span className="w-8 text-center text-white">{item.quantity}</span>
                          <button onClick={() => setQty(item.id, item.quantity + 1)} className="w-8 h-8 bg-[#0B1D2B]/50 flex items-center justify-center text-[#A9B9C7] hover:text-white">+</button>
                        </div>
                        <button onClick={() => remove(item.id)} className="text-[#A9B9C7] hover:text-red-500 transition-colors">
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="lg:col-span-1">
              <div className="bg-[#102536] rounded-xl border border-[#19384B] p-6 sticky top-24">
                <div className="border-b border-[#19384B] pb-4 mb-4">
                  <div className="flex justify-between text-sm mb-1"><span className="text-[#A9B9C7]">Subtotal</span><span className="font-medium text-white">Br {subtotal.toLocaleString()}</span></div>
                  <div className="flex justify-between text-sm mb-1"><span className="text-[#A9B9C7]">Delivery fee</span><span className="font-medium text-white">Br 0</span></div>
                </div>
                <div className="flex justify-between text-lg font-bold text-white mb-6">
                  <span>Total</span>
                  <span>Br {subtotal.toLocaleString()}</span>
                </div>
                <div>
                  <button type="button" onClick={() => navigate("/checkout")} disabled={items.length === 0} className="w-full py-3 rounded-xl font-semibold text-white bg-[#079FE8] hover:bg-[#32B9FF] hover:shadow-[0_0_20px_rgba(7,159,232,0.4)] transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                    Proceed to Checkout
                  </button>
                  <div className="mt-3 space-y-2 text-xs text-[#A9B9C7]">
                    <div className="flex items-center gap-2"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#079FE8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="11" width="22" height="12" rx="2" ry="2"/><path d="M7 17v-5l7-5 7 5"/></svg> Cash</div>
                    <div className="flex items-center gap-2"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#079FE8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 4 8 8 8 8z"/></svg> Telebirr</div>
                    <div className="flex items-center gap-2"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#079FE8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="7" y2="10"/><line x1="7" y1="21" x2="7" y2="14"/><path d="M14 4v16"/><path d="M15 14h3"/></svg> CBE Birr</div>
                    <div className="flex items-center gap-2"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#079FE8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 20v-6g4V6H5v6"/></svg> Bank Transfer</div>
                  </div>
                </div>
                <p className="text-xs text-[#A9B9C7] mt-4">Payment methods configurable. Pay on delivery or via mobile banking.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Cart;
