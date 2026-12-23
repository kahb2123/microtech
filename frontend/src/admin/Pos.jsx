import { useState, useEffect, useRef } from "react";
import LocalizedText from "../components/LocalizedText";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";
import { Search, Plus, Minus, Trash2, Printer, X, UserPlus, User, ShoppingCart, CheckCircle, AlertCircle, Eye } from "lucide-react";
import { formatCurrency, badgeClass } from "../utils/badge";
import { useLanguage } from "../context/LanguageContext";
import { getImageUrl } from "../utils/imageUrl";

const formatBr = (n) => `Br ${Number(n || 0).toLocaleString()}`;

const emptyCustomer = { first_name: "", last_name: "", phone: "", email: "" };

const Pos = () => {
  const { user, hasPermission } = useAuth();
  const { t } = useLanguage();
  const canDiscount = hasPermission("pos_discount");
  const canCredit = hasPermission("pos_sale");

  const [productQuery, setProductQuery] = useState("");
  const [products, setProducts] = useState([]);
  const [searching, setSearching] = useState(false);
  const [productError, setProductError] = useState("");

  const [cart, setCart] = useState([]);
  const [customerMode, setCustomerMode] = useState("walkin"); // walkin | existing
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerResults, setCustomerResults] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [newCustomer, setNewCustomer] = useState({ first_name: "", last_name: "", phone: "" });
  const [creatingCustomer, setCreatingCustomer] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [paymentStatus, setPaymentStatus] = useState("Paid");
  const [amountPaid, setAmountPaid] = useState("");
  const [orderDiscount, setOrderDiscount] = useState("");
  const [completing, setCompleting] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const searchTimer = useRef(null);
  const detailsRequest = useRef(0);

  useEffect(() => {
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(async () => {
      setSearching(true);
      setProductError("");
      try {
        const params = { availability: "in_stock", limit: 100 };
        if (productQuery.trim()) params.search = productQuery.trim();
        const res = await API.get("/products", { params });
        const list = res.data.data?.data || res.data.data || res.data || [];
        setProducts(Array.isArray(list) ? list : []);
      } catch (e) {
        setProducts([]);
        setProductError(e.response?.data?.message || "Could not load products");
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(searchTimer.current);
  }, [productQuery]);

  useEffect(() => {
    if (customerMode !== "existing" || !customerSearch) { setCustomerResults([]); return; }
    const t = setTimeout(async () => {
      try {
        const res = await API.get("/customers", { params: { search: customerSearch } });
        const list = res.data.data?.data || res.data.data || res.data || [];
        setCustomerResults(Array.isArray(list) ? list : []);
      } catch (e) { setCustomerResults([]); }
    }, 300);
    return () => clearTimeout(t);
  }, [customerSearch, customerMode]);

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.product_id === product.id);
      if (existing) {
        if (existing.quantity >= product.available_quantity) {
          setError(`Only ${product.available_quantity} available for ${product.name}`);
          return prev;
        }
        return prev.map((c) => c.product_id === product.id ? { ...c, quantity: c.quantity + 1 } : c);
      }
      if (product.available_quantity < 1) {
        setError(`${product.name} is out of stock`);
        return prev;
      }
      return [...prev, {
        product_id: product.id,
        name: product.name,
        sku: product.sku,
        unit_price: Number(product.selling_price),
        quantity: 1,
        discount: 0,
        available_quantity: product.available_quantity,
      }];
    });
    setError("");
  };

  const openProductDetails = async (product) => {
    const requestId = detailsRequest.current + 1;
    detailsRequest.current = requestId;
    setSelectedProduct(product);
    setDetailsLoading(true);
    setDetailsError("");
    try {
      const response = await API.get(`/products/${product.id}`);
      if (detailsRequest.current === requestId) {
        setSelectedProduct(response.data?.data || response.data);
      }
    } catch (detailsRequestError) {
      if (detailsRequest.current === requestId) {
        setDetailsError(detailsRequestError.response?.data?.message || t("Could not load product details"));
      }
    } finally {
      if (detailsRequest.current === requestId) setDetailsLoading(false);
    }
  };

  const closeProductDetails = () => {
    detailsRequest.current += 1;
    setSelectedProduct(null);
    setDetailsLoading(false);
    setDetailsError("");
  };

  const updateQty = (pid, delta) => {
    setCart((prev) => prev.map((c) => {
      if (c.product_id !== pid) return c;
      const newQty = c.quantity + delta;
      if (newQty < 1) return c;
      if (newQty > c.available_quantity) {
        setError(`Only ${c.available_quantity} available for ${c.name}`);
        return c;
      }
      return { ...c, quantity: newQty };
    }));
    setError("");
  };

  const removeItem = (pid) => setCart((prev) => prev.filter((c) => c.product_id !== pid));

  const updateItemDiscount = (pid, value) => {
    setCart((prev) => prev.map((c) => c.product_id === pid ? { ...c, discount: Number(value) || 0 } : c));
  };

  const subtotal = cart.reduce((s, c) => s + c.unit_price * c.quantity, 0);
  const itemDiscounts = cart.reduce((s, c) => s + (c.discount || 0), 0);
  const orderDisc = Number(orderDiscount) || 0;
  const grandTotal = Math.max(0, subtotal - itemDiscounts - orderDisc);
  const totalDiscount = itemDiscounts + orderDisc;
  const paid = Number(amountPaid) || 0;
  const balance = Math.max(0, grandTotal - paid);

  const createCustomer = async () => {
    if (!newCustomer.first_name || !newCustomer.last_name || !newCustomer.phone) {
      alert("First name, last name and phone are required");
      return;
    }
    setCreatingCustomer(true);
    try {
      const res = await API.post("/customers", newCustomer);
      const id = res.data.data?.id || res.data.id;
      setSelectedCustomer({ id, ...newCustomer });
      setCustomerMode("existing");
      setNewCustomer(emptyCustomer);
    } catch (e) {
      alert(e.response?.data?.message || "Failed to create customer");
    } finally {
      setCreatingCustomer(false);
    }
  };

  const completeSale = async () => {
    setError("");
    if (!cart.length) { setError("Cart is empty"); return; }
    if (!customerMode === "existing" && !selectedCustomer) {
      // walk-in OK
    }
    // walk-in requires name? Optional - allow walk-in without name
    const customerName = selectedCustomer
      ? `${selectedCustomer.first_name} ${selectedCustomer.last_name}`.trim()
      : `${newCustomer.first_name} ${newCustomer.last_name}`.trim();
    const customerPhone = selectedCustomer ? selectedCustomer.phone : newCustomer.phone;

    // If walk-in with name provided, create customer record
    let customerId = selectedCustomer ? selectedCustomer.id : null;
    if (!customerId && customerMode === "walkin" && newCustomer.first_name && newCustomer.last_name && newCustomer.phone) {
      try {
        const res = await API.post("/customers", newCustomer);
        customerId = res.data.data?.id || res.data.id;
      } catch (e) {
        // ignore, proceed as walk-in
      }
    }

    const items = cart.map((c) => ({ product_id: c.product_id, quantity: c.quantity, discount: c.discount }));

    setCompleting(true);
    try {
      const saleStartedAt = Date.now();
      const res = await API.post("/pos/sales", {
        customer_id: customerId,
        payment_method: paymentMethod,
        amount_paid: paymentStatus === "Unpaid" ? 0 : (paymentStatus === "Partially Paid" ? paid : grandTotal),
        discount: orderDisc,
        items,
      });
      const sale = res.data.data;
      // reset
      setCart([]);
      setAmountPaid("");
      setOrderDiscount("");
      setPaymentStatus("Paid");
      setPaymentMethod("Cash");
      setNewCustomer(emptyCustomer);
      setSelectedCustomer(null);

      let receiptId = sale?.id || sale?.sale_number;
      let historyLookupError = "";
      if (!receiptId) {
        try {
          const historyResponse = await API.get("/pos/my-sales", { params: { limit: 5 } });
          const historyData = historyResponse.data?.data;
          const recentSales = Array.isArray(historyData?.data)
            ? historyData.data
            : Array.isArray(historyData) ? historyData : [];
          const expectedTotal = subtotal - orderDisc;
          const matchingSale = recentSales.find((candidate) => {
            const createdAt = new Date(candidate.created_at).getTime();
            return Number.isFinite(createdAt) &&
              createdAt >= saleStartedAt - 5 * 60 * 1000 &&
              Math.abs(Number(candidate.total_amount) - expectedTotal) < 0.01 &&
              candidate.payment_method === paymentMethod &&
              String(candidate.customer_id || "") === String(customerId || "");
          });
          receiptId = matchingSale?.id || matchingSale?.sale_number;
        } catch (historyError) {
          historyLookupError = historyError.response?.data?.message || historyError.message;
        }
      }
      if (!receiptId) {
        const errorDetails = historyLookupError ? ` Details: ${historyLookupError}` : "";
        setError(`Sale completed, but the receipt reference could not be found. Verify it in My Sales History and restart the backend if this continues.${errorDetails}`);
        return;
      }

      try {
        const receiptResponse = await API.get(`/pos/receipt/${receiptId}`);
        setReceipt(receiptResponse.data.data || receiptResponse.data);
      } catch (receiptError) {
        setError(receiptError.response?.data?.message || "Sale completed, but the receipt could not be loaded. Find it in My Sales History.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to complete sale");
    } finally {
      setCompleting(false);
    }
  };

  const printReceipt = () => {
    window.print();
  };

  const downloadReceipt = () => {
    // Use browser print-to-PDF via window.print with the receipt in a new window
    const content = document.getElementById("receipt-print").innerHTML;
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`<html><head><title>Receipt</title><style>body{font-family:Arial,sans-serif;padding:20px;}</style></head><body>${content}</body></html>`);
    w.document.close();
    w.focus();
    w.print();
  };

  const staffName = user ? `${user.first_name || ""} ${user.last_name || ""}`.trim() : "";

  return (
    <div className="p-3 sm:p-4 lg:p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-dark flex items-center gap-2"><ShoppingCart size={24} /> <LocalizedText>Quick Sale / POS</LocalizedText></h1>
        <span className="text-sm text-gray-500">Staff: {staffName}</span>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* LEFT: customer + products */}
        <div className="lg:col-span-2 space-y-4">
          {/* Customer info */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
            <h2 className="font-semibold text-dark mb-3 flex items-center gap-2"><User size={18} /> Customer Information</h2>
            <div className="flex gap-2 mb-3">
              <button onClick={() => setCustomerMode("walkin")} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${customerMode === "walkin" ? "bg-primary text-white" : "bg-gray-100 text-gray-700"}`}>Walk-in</button>
              <button onClick={() => setCustomerMode("existing")} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${customerMode === "existing" ? "bg-primary text-white" : "bg-gray-100 text-gray-700"}`}>Existing Customer</button>
            </div>

            {customerMode === "walkin" ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input className="input" placeholder="First name (optional)" value={newCustomer.first_name} onChange={(e) => setNewCustomer({ ...newCustomer, first_name: e.target.value })} />
                <input className="input" placeholder="Last name (optional)" value={newCustomer.last_name} onChange={(e) => setNewCustomer({ ...newCustomer, last_name: e.target.value })} />
                <input className="input" placeholder="Phone (optional)" value={newCustomer.phone} onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })} />
              </div>
            ) : (
              <div>
                <div className="relative mb-2">
                  <Search size={16} className="absolute left-3 top-3 text-gray-400" />
                  <input className="input pl-10" placeholder="Search customer by name or phone..." value={customerSearch} onChange={(e) => setCustomerSearch(e.target.value)} />
                </div>
                {customerResults.length > 0 && (
                  <div className="border rounded-lg max-h-40 overflow-y-auto">
                    {customerResults.map((c) => (
                      <button key={c.id} onClick={() => { setSelectedCustomer(c); setCustomerSearch(""); setCustomerResults([]); }} className="w-full text-left px-3 py-2 hover:bg-gray-50 text-sm border-b last:border-b-0">
                        <div className="font-medium text-dark">{c.first_name} {c.last_name}</div>
                        <div className="text-xs text-gray-500">{c.phone}</div>
                      </button>
                    ))}
                  </div>
                )}
                {selectedCustomer && (
                  <div className="mt-2 p-2 bg-green-50 rounded-lg flex items-center justify-between text-sm">
                    <span className="text-green-700 font-medium">{selectedCustomer.first_name} {selectedCustomer.last_name} — {selectedCustomer.phone}</span>
                    <button onClick={() => setSelectedCustomer(null)} className="text-gray-400 hover:text-gray-600"><X size={14} /></button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Product search */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
            <h2 className="font-semibold text-dark mb-3">Products</h2>
            <div className="relative mb-3">
              <Search size={16} className="absolute left-3 top-3 text-gray-400" />
              <input className="input pl-10" placeholder="Search by name, SKU or barcode..." value={productQuery} onChange={(e) => setProductQuery(e.target.value)} />
            </div>
            {searching && <div className="text-sm text-gray-500 mb-2">{productQuery ? "Searching..." : "Loading products..."}</div>}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-96 overflow-y-auto">
              {products.map((p) => (
                <div key={p.id} className="rounded-lg border border-gray-100 bg-white p-2 hover:border-primary hover:shadow-sm">
                  <button type="button" onClick={() => addToCart(p)} className="w-full text-left">
                    <div className="mb-2 flex h-24 w-full items-center justify-center overflow-hidden rounded bg-gray-50">
                      {p.images && p.images[0] ? (
                        <img src={getImageUrl(p.images[0].image_url || p.images[0].url)} alt={p.name} className="h-full w-full object-contain" />
                      ) : (
                        <span className="text-2xl text-gray-300">📦</span>
                      )}
                    </div>
                    <div className="line-clamp-2 text-xs font-medium text-dark">{p.name}</div>
                    <div className="text-xs text-gray-500">{p.sku}</div>
                    <div className="mt-1 text-sm font-bold text-primary">{formatBr(p.selling_price)}</div>
                    <div className="text-xs text-gray-400">Stock: {p.available_quantity}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => openProductDetails(p)}
                    className="mt-2 flex w-full items-center justify-center gap-1 rounded border border-primary px-2 py-1.5 text-xs font-medium text-primary hover:bg-primary hover:text-white"
                  >
                    <Eye size={14} /> {t("View Details")}
                  </button>
                </div>
              ))}
              {!searching && productError && (
                <div className="col-span-full text-center py-6 text-red-600 text-sm">{productError}</div>
              )}
              {!searching && !productError && products.length === 0 && (
                <div className="col-span-full text-center py-6 text-gray-500 text-sm">
                  {productQuery ? "No products found" : "No available products"}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: cart + payment */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
            <h2 className="font-semibold text-dark mb-3 flex items-center gap-2"><ShoppingCart size={18} /> Cart ({cart.length})</h2>
            {cart.length === 0 ? (
              <div className="text-sm text-gray-500 text-center py-6">Cart is empty</div>
            ) : (
              <div className="space-y-3">
                {cart.map((c) => (
                  <div key={c.product_id} className="border-b pb-2 last:border-b-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-dark truncate">{c.name}</div>
                        <div className="text-xs text-gray-500">{c.sku} · {formatBr(c.unit_price)}</div>
                      </div>
                      <button onClick={() => removeItem(c.product_id)} className="text-red-500 hover:text-red-700"><Trash2 size={14} /></button>
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <div className="flex items-center gap-1">
                        <button onClick={() => updateQty(c.product_id, -1)} className="w-7 h-7 rounded border flex items-center justify-center text-gray-600 hover:bg-gray-50"><Minus size={12} /></button>
                        <span className="w-8 text-center text-sm font-medium">{c.quantity}</span>
                        <button onClick={() => updateQty(c.product_id, 1)} className="w-7 h-7 rounded border flex items-center justify-center text-gray-600 hover:bg-gray-50"><Plus size={12} /></button>
                      </div>
                      <div className="text-sm font-medium text-dark">{formatBr(c.unit_price * c.quantity)}</div>
                    </div>
                    {canDiscount && (
                      <div className="mt-1 flex items-center gap-2">
                        <label className="text-xs text-gray-500">Discount (Br):</label>
                        <input type="number" min="0" step="0.01" className="input w-24 py-1 text-xs" value={c.discount} onChange={(e) => updateItemDiscount(c.product_id, e.target.value)} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 border-t pt-3 space-y-1 text-sm">
              <div className="flex justify-between text-gray-600"><span>Subtotal</span><span>{formatBr(subtotal)}</span></div>
              <div className="flex justify-between text-gray-600"><span>Item discounts</span><span>-{formatBr(itemDiscounts)}</span></div>
              {canDiscount && (
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Order discount (Br)</span>
                  <input type="number" min="0" step="0.01" className="input w-24 py-1 text-xs" value={orderDiscount} onChange={(e) => setOrderDiscount(e.target.value)} />
                </div>
              )}
              <div className="flex justify-between font-bold text-dark text-base pt-1 border-t"><span>Grand Total</span><span>{formatBr(grandTotal)}</span></div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 space-y-3">
            <h2 className="font-semibold text-dark">Payment</h2>
            <div>
              <label className="label">Payment Method</label>
              <select className="input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                <option>Cash</option>
                <option>Bank transfer</option>
                <option>Telebirr</option>
                <option>Card</option>
                <option>Other</option>
              </select>
            </div>
            <div>
              <label className="label">Payment Status</label>
              <select className="input" value={paymentStatus} onChange={(e) => { setPaymentStatus(e.target.value); if (e.target.value === "Paid") setAmountPaid(String(grandTotal)); if (e.target.value === "Unpaid") setAmountPaid("0"); }}>
                <option>Paid</option>
                <option>Partially Paid</option>
                <option>Unpaid</option>
              </select>
            </div>
            {(paymentStatus === "Partially Paid" || paymentStatus === "Unpaid") && (
              <div>
                <label className="label">Amount Paid (Br)</label>
                <input type="number" min="0" step="0.01" className="input" value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} />
                <div className="text-xs text-gray-500 mt-1">Balance due: {formatBr(balance)}</div>
              </div>
            )}
            <button onClick={completeSale} disabled={completing || !cart.length} className="w-full btn-primary py-3 text-base font-semibold disabled:opacity-50">
              {completing ? "Processing..." : "Complete Sale"}
            </button>
          </div>
        </div>
      </div>

      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-5">
          <button type="button" aria-label={t("Close")} className="fixed inset-0 cursor-default" onClick={closeProductDetails} />
          <div role="dialog" aria-modal="true" aria-labelledby="pos-product-detail-title" className="relative z-10 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id="pos-product-detail-title" className="text-xl font-bold text-dark">{t("Product Details")}</h2>
                <p className="mt-1 text-sm text-gray-600">{selectedProduct.name}</p>
              </div>
              <button type="button" onClick={closeProductDetails} aria-label={t("Close")} className="text-gray-500 hover:text-dark"><X size={22} /></button>
            </div>

            {detailsLoading && <p className="mb-3 text-sm text-gray-500">{t("Loading product details...")}</p>}
            {detailsError && <p className="mb-3 rounded bg-red-50 p-3 text-sm text-red-700">{detailsError}</p>}

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="flex min-h-52 items-center justify-center rounded-lg bg-gray-50 p-3">
                {selectedProduct.images?.[0]?.image_url ? (
                  <img src={getImageUrl(selectedProduct.images[0].image_url)} alt={selectedProduct.name} className="max-h-64 w-full object-contain" />
                ) : (
                  <span className="text-4xl text-gray-300">📦</span>
                )}
              </div>
              <div className="space-y-3">
                <p className="text-2xl font-bold text-primary">{formatBr(selectedProduct.selling_price)}</p>
                <p className="text-sm text-gray-700">{selectedProduct.short_description || selectedProduct.description || t("No description available.")}</p>
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
                  <dt className="font-medium text-gray-600">{t("SKU:")}</dt><dd>{selectedProduct.sku || "-"}</dd>
                  <dt className="font-medium text-gray-600">{t("Brand:")}</dt><dd>{selectedProduct.brand || "-"}</dd>
                  <dt className="font-medium text-gray-600">{t("Model:")}</dt><dd>{selectedProduct.model || "-"}</dd>
                  <dt className="font-medium text-gray-600">{t("Category:")}</dt><dd>{selectedProduct.category_name || "-"}</dd>
                  <dt className="font-medium text-gray-600">{t("Condition")}</dt><dd>{selectedProduct.condition || "-"}</dd>
                  <dt className="font-medium text-gray-600">{t("Warranty:")}</dt><dd>{selectedProduct.warranty_period || "N/A"}</dd>
                  <dt className="font-medium text-gray-600">{t("Available:")}</dt><dd>{selectedProduct.available_quantity ?? selectedProduct.stock_quantity ?? 0}</dd>
                </dl>
              </div>
            </div>

            {selectedProduct.specifications?.length > 0 && (
              <section className="mt-5">
                <h3 className="mb-2 font-semibold text-dark">{t("Technical Specifications")}</h3>
                <dl className="grid gap-2 sm:grid-cols-2">
                  {selectedProduct.specifications.map((spec) => (
                    <div key={spec.id || spec.spec_key} className="rounded bg-gray-50 p-3 text-sm">
                      <dt className="font-medium text-gray-600">{spec.spec_key}</dt>
                      <dd className="mt-1 text-dark">{spec.spec_value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            <div className="mt-6 flex justify-end gap-3 border-t pt-4">
              <button type="button" onClick={closeProductDetails} className="rounded-lg px-4 py-2 text-gray-600 hover:bg-gray-100">{t("Close")}</button>
              <button type="button" onClick={() => { addToCart(selectedProduct); closeProductDetails(); }} className="btn-primary flex items-center gap-2 px-5">
                <Plus size={16} /> {t("Add to Sale")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt modal */}
      {receipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 print:bg-white">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-4 print:hidden">
              <h3 className="text-lg font-bold text-dark">Sale Complete</h3>
              <button onClick={() => setReceipt(null)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div id="receipt-print" className="receipt">
              <div className="text-center mb-4">
                <h2 className="text-xl font-bold text-dark">MicroTech Computers</h2>
                <p className="text-xs text-gray-600">Addis Ababa, Megenagna, Metebaber Building, 2nd Floor.</p>
                <p className="text-xs text-gray-600">Phone: 0921778272</p>
                <p className="text-xs text-gray-600">Telegram: https://t.me/microtech22</p>
              </div>
              <div className="border-t border-b border-gray-200 py-2 mb-2 text-xs">
                <div className="flex justify-between"><span>Sale #:</span><span className="font-medium">{receipt.sale?.sale_number}</span></div>
                <div className="flex justify-between"><span>Date:</span><span>{new Date(receipt.sale?.created_at || receipt.sale?.sale_date).toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Customer:</span><span>{receipt.sale?.customer_name || "Walk-in"}</span></div>
                <div className="flex justify-between"><span>Phone:</span><span>{receipt.sale?.customer_phone || "-"}</span></div>
                <div className="flex justify-between"><span>Staff:</span><span>{receipt.sale?.staff_first_name} {receipt.sale?.staff_last_name}</span></div>
              </div>
              <table className="w-full text-xs mb-2">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-1">Item</th>
                    <th className="text-center py-1">Qty</th>
                    <th className="text-right py-1">Unit</th>
                    <th className="text-right py-1">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {(receipt.items || []).map((it) => (
                    <tr key={it.id} className="border-b border-gray-100">
                      <td className="py-1">{it.name || it.product_name} {it.sku ? `(${it.sku})` : ""}</td>
                      <td className="text-center py-1">{it.quantity}</td>
                      <td className="text-right py-1">{formatBr(it.unit_price)}</td>
                      <td className="text-right py-1">{formatBr(it.total_price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="text-xs space-y-1">
                <div className="flex justify-between"><span>Subtotal</span><span>{formatBr(receipt.sale?.subtotal)}</span></div>
                <div className="flex justify-between"><span>Discount</span><span>-{formatBr(receipt.sale?.discount)}</span></div>
                <div className="flex justify-between font-bold"><span>Grand Total</span><span>{formatBr(receipt.sale?.total_amount)}</span></div>
                <div className="flex justify-between"><span>Amount Paid</span><span>{formatBr(receipt.sale?.amount_paid)}</span></div>
                <div className="flex justify-between"><span>Balance Due</span><span>{formatBr(receipt.sale?.remaining_balance)}</span></div>
                <div className="flex justify-between"><span>Payment Method</span><span>{receipt.sale?.payment_method}</span></div>
                <div className="flex justify-between"><span>Payment Status</span><span className={badgeClass(receipt.sale?.payment_status)}>{receipt.sale?.payment_status}</span></div>
              </div>
              <div className="text-center text-xs text-gray-500 mt-4">Thank you for your purchase!</div>
            </div>
            <div className="flex gap-2 mt-4 print:hidden">
              <button onClick={printReceipt} className="flex-1 btn-primary flex items-center justify-center gap-2"><Printer size={16} /> Print Receipt</button>
              <button onClick={downloadReceipt} className="flex-1 px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-2"><Printer size={16} /> Download PDF</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Pos;
