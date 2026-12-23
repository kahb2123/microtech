import { useCallback, useEffect, useState } from "react";
import LocalizedText from "../components/LocalizedText";
import API from "../services/api";
import { Eye, Pencil, Plus, Trash2, X } from "lucide-react";
import { formatCurrency, badgeClass } from "../utils/badge";
import { useAuth } from "../context/AuthContext";

const responseList = (response) => response.data.data?.data || response.data.data || [];
const localDate = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};

const emptyPurchase = () => ({
  supplier_id: "",
  purchase_date: localDate(),
  payment_method: "",
  additional_costs: "0",
  notes: "",
  receive_stock: true,
  items: [{ product_id: "", quantity: "1", unit_cost: "" }],
});

const AdminPurchases = () => {
  const { hasPermission } = useAuth();
  const canManagePurchases = hasPermission("manage_purchases");
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [receiving, setReceiving] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [modal, setModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [details, setDetails] = useState(null);
  const [form, setForm] = useState(emptyPurchase);

  const loadPurchases = useCallback(async () => {
    setLoading(true);
    try {
      const response = await API.get("/purchases");
      setPurchases(responseList(response));
    } catch (err) {
      alert(err.response?.data?.message || "Could not load purchases");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPurchases();
    Promise.all([API.get("/suppliers"), API.get("/products?active=true&limit=100")])
      .then(([supplierResponse, productResponse]) => {
        setSuppliers(responseList(supplierResponse));
        setProducts(responseList(productResponse));
      })
      .catch((err) => alert(err.response?.data?.message || "Could not load suppliers or products"));
  }, [loadPurchases]);

  const receive = async (purchase) => {
    if (!window.confirm(`Receive all remaining items in ${purchase.purchase_number}? This will update inventory.`)) return;
    setReceiving(purchase.id);
    try {
      await API.post(`/purchases/${purchase.id}/receive`);
      await loadPurchases();
    } catch (err) {
      alert(err.response?.data?.message || "Could not receive this purchase");
    } finally {
      setReceiving(null);
    }
  };

  const openNewPurchase = () => {
    setEditingId(null);
    setForm(emptyPurchase());
    setModal(true);
  };

  const openEditPurchase = async (purchaseId) => {
    try {
      const response = await API.get(`/purchases/${purchaseId}`);
      const purchase = response.data.data;
      setEditingId(purchase.id);
      setForm({
        supplier_id: purchase.supplier_id ? String(purchase.supplier_id) : "",
        purchase_date: purchase.purchase_date?.slice(0, 10) || localDate(),
        payment_method: purchase.payment_method || "",
        additional_costs: String(purchase.additional_costs ?? 0),
        notes: purchase.notes || "",
        receive_stock: false,
        items: (purchase.items || []).map((item) => ({
          product_id: String(item.product_id),
          quantity: String(item.quantity),
          unit_cost: String(item.unit_cost),
        })),
      });
      setDetails(null);
      setModal(true);
    } catch (err) {
      alert(err.response?.data?.message || "Could not load purchase for editing");
    }
  };

  const chooseProduct = (index, productId) => {
    const product = products.find((entry) => String(entry.id) === String(productId));
    const items = [...form.items];
    items[index] = {
      ...items[index],
      product_id: productId,
      unit_cost: product ? String(product.purchase_cost || "") : "",
    };
    setForm({ ...form, items });
  };

  const updateItem = (index, key, value) => {
    const items = [...form.items];
    items[index] = { ...items[index], [key]: value };
    setForm({ ...form, items });
  };

  const savePurchase = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        supplier_id: form.supplier_id ? Number(form.supplier_id) : null,
        additional_costs: Number(form.additional_costs || 0),
        receive_stock: Boolean(form.receive_stock),
        items: form.items.map((item) => ({
          product_id: Number(item.product_id),
          quantity: Number(item.quantity),
          unit_cost: Number(item.unit_cost),
        })),
      };
      if (editingId) await API.put(`/purchases/${editingId}`, payload);
      else await API.post("/purchases", payload);
      setModal(false);
      setEditingId(null);
      await loadPurchases();
    } catch (err) {
      alert(err.response?.data?.message || `Could not ${editingId ? "update" : "create"} purchase`);
    } finally {
      setSaving(false);
    }
  };

  const deletePurchase = async (purchase) => {
    if (!window.confirm(`Delete unreceived purchase ${purchase.purchase_number}? This cannot be undone.`)) return;
    setDeleting(purchase.id);
    try {
      await API.delete(`/purchases/${purchase.id}`);
      if (details?.id === purchase.id) setDetails(null);
      await loadPurchases();
    } catch (err) {
      alert(err.response?.data?.message || "Could not delete purchase");
    } finally {
      setDeleting(null);
    }
  };

  const showDetails = async (purchaseId) => {
    try {
      const response = await API.get(`/purchases/${purchaseId}`);
      setDetails(response.data.data);
    } catch (err) {
      alert(err.response?.data?.message || "Could not load purchase details");
    }
  };

  const grandTotal = form.items.reduce(
    (total, item) => total + (Number(item.quantity) || 0) * (Number(item.unit_cost) || 0),
    0
  ) + (Number(form.additional_costs) || 0);

  return (
    <div className="p-3 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-dark"><LocalizedText>Purchases</LocalizedText></h1>
          <p className="text-sm text-gray-500">Received purchases immediately update on-hand stock, valuation, and movement history in Inventory.</p>
        </div>
        {canManagePurchases && (
          <button onClick={openNewPurchase} className="btn-primary flex items-center justify-center gap-2">
            <Plus size={18} /> New Purchase
          </button>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="table min-w-[850px]">
            <thead><tr><th>Purchase #</th><th>Supplier</th><th>Date</th><th className="text-right">Total</th><th className="text-center">Status</th><th className="text-center">Payment</th><th className="text-right">Actions</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan="7" className="py-8 text-center text-gray-500">Loading purchases...</td></tr> : purchases.length ? purchases.map((purchase) => (
                <tr key={purchase.id} className="hover:bg-gray-50">
                  <td className="text-sm font-medium text-dark">{purchase.purchase_number}</td>
                  <td className="text-sm text-gray-700">{purchase.supplier_name || "-"}</td>
                  <td className="text-sm text-gray-500">{purchase.purchase_date?.slice(0, 10) || "-"}</td>
                  <td className="text-right text-sm font-medium text-dark">{formatCurrency(purchase.total_amount)}</td>
                  <td className="text-center text-sm"><span className={`rounded px-2 py-1 text-xs font-medium ${badgeClass(purchase.status)}`}>{purchase.status}</span></td>
                  <td className="text-center text-sm"><span className={`rounded px-2 py-1 text-xs font-medium ${badgeClass(purchase.payment_status)}`}>{purchase.payment_status || "Unpaid"}</span></td>
                  <td className="text-right text-sm">
                    <button onClick={() => showDetails(purchase.id)} className="mr-3 inline-flex items-center gap-1 text-primary hover:underline"><Eye size={15} /> Details</button>
                    {canManagePurchases && purchase.status === "Ordered" && (
                      <>
                        <button onClick={() => openEditPurchase(purchase.id)} className="mr-3 inline-flex items-center gap-1 text-primary hover:underline">
                          <Pencil size={14} /> Edit
                        </button>
                        <button disabled={deleting === purchase.id} onClick={() => deletePurchase(purchase)} className="mr-3 inline-flex items-center gap-1 text-red-600 hover:underline disabled:opacity-50">
                          <Trash2 size={14} /> {deleting === purchase.id ? "Deleting..." : "Delete"}
                        </button>
                      </>
                    )}
                    {canManagePurchases && ["Ordered", "Partially Received"].includes(purchase.status) && (
                      <button disabled={receiving === purchase.id} onClick={() => receive(purchase)} className="text-green-700 hover:underline disabled:opacity-50">
                        {receiving === purchase.id ? "Receiving..." : "Receive Stock"}
                      </button>
                    )}
                  </td>
                </tr>
              )) : <tr><td colSpan="7" className="py-8 text-center text-gray-500">No purchases found.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <button type="button" className="fixed inset-0 bg-black/50" onClick={() => setModal(false)} aria-label="Close purchase form" />
          <div className="relative z-10 max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div><h2 className="text-xl font-bold text-dark">{editingId ? "Edit Purchase" : "New Purchase"}</h2><p className="text-sm text-gray-500">Products must exist before a purchase can be received.</p></div>
              <button type="button" onClick={() => setModal(false)} aria-label="Close" className="text-gray-400"><X size={22} /></button>
            </div>
            <form onSubmit={savePurchase} className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="label">Supplier</label>
                  <select className="input" value={form.supplier_id} onChange={(event) => setForm({ ...form, supplier_id: event.target.value })}>
                    <option value="">No supplier</option>
                    {suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
                  </select>
                </div>
                <div><label className="label">Purchase Date *</label><input className="input" type="date" value={form.purchase_date} onChange={(event) => setForm({ ...form, purchase_date: event.target.value })} required /></div>
                <div><label className="label">Payment Method</label><input className="input" value={form.payment_method} onChange={(event) => setForm({ ...form, payment_method: event.target.value })} placeholder="Cash, bank transfer..." /></div>
                <div><label className="label">Additional Costs (Br)</label><input className="input" type="number" min="0" step="0.01" value={form.additional_costs} onChange={(event) => setForm({ ...form, additional_costs: event.target.value })} /></div>
              </div>

              <label className="flex items-start gap-3 rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={Boolean(form.receive_stock)}
                  onChange={(event) => setForm({ ...form, receive_stock: event.target.checked })}
                  className="mt-0.5 rounded text-primary"
                />
                <span>
                  <span className="block font-medium text-dark">Receive stock into Inventory now</span>
                  <span className="mt-0.5 block text-xs text-gray-600">
                    {form.receive_stock
                      ? "Saving this purchase will immediately add its quantities to on-hand inventory."
                      : "This stays an order only; use Receive Stock when the goods arrive."}
                  </span>
                </span>
              </label>

              <div className="space-y-3">
                <div className="flex items-center justify-between"><h3 className="font-semibold text-dark">Products</h3><button type="button" onClick={() => setForm({ ...form, items: [...form.items, { product_id: "", quantity: "1", unit_cost: "" }] })} className="text-sm text-primary hover:underline">Add item</button></div>
                {form.items.map((item, index) => (
                  <div key={index} className="grid grid-cols-1 items-end gap-3 rounded-lg border border-gray-100 p-3 sm:grid-cols-[minmax(0,1fr)_100px_140px_36px]">
                    <div>
                      <label className="label">Product *</label>
                      <select className="input" value={item.product_id} onChange={(event) => chooseProduct(index, event.target.value)} required>
                        <option value="">Select product</option>
                        {products.map((product) => <option key={product.id} value={product.id}>{product.name} ({product.sku})</option>)}
                      </select>
                    </div>
                    <div><label className="label">Quantity *</label><input className="input" type="number" min="1" step="1" value={item.quantity} onChange={(event) => updateItem(index, "quantity", event.target.value)} required /></div>
                    <div><label className="label">Unit Cost (Br) *</label><input className="input" type="number" min="0" step="0.01" value={item.unit_cost} onChange={(event) => updateItem(index, "unit_cost", event.target.value)} required /></div>
                    <button type="button" disabled={form.items.length === 1} onClick={() => setForm({ ...form, items: form.items.filter((_, itemIndex) => itemIndex !== index) })} className="h-10 text-red-600 disabled:opacity-30" aria-label="Remove item"><X size={18} /></button>
                  </div>
                ))}
              </div>

              <div><label className="label">Notes</label><textarea className="input" rows="2" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></div>
              <div className="flex items-center justify-between border-t pt-4"><span className="text-sm text-gray-500">Estimated total</span><strong className="text-lg text-dark">{formatCurrency(grandTotal)}</strong></div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setModal(false)} className="rounded-lg px-4 py-2 text-gray-600 hover:bg-gray-100">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary px-5 disabled:opacity-60">
                  {saving ? (editingId ? "Updating..." : "Creating...") : (editingId ? "Update Purchase" : "Create Purchase")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {details && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <button type="button" className="fixed inset-0 bg-black/50" onClick={() => setDetails(null)} aria-label="Close purchase details" />
          <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div><h2 className="text-xl font-bold text-dark">{details.purchase_number}</h2><p className="text-sm text-gray-500">{details.purchase_date?.slice(0, 10)} · {details.status}</p></div>
              <button type="button" onClick={() => setDetails(null)} aria-label="Close" className="text-gray-400"><X size={22} /></button>
            </div>
            <div className="overflow-x-auto">
              <table className="table min-w-[550px]">
                <thead><tr><th>Product</th><th>SKU</th><th className="text-right">Ordered</th><th className="text-right">Received</th><th className="text-right">Unit Cost</th></tr></thead>
                <tbody>{details.items?.map((item) => (
                  <tr key={item.id}><td className="text-sm">{item.name}</td><td className="text-sm text-gray-500">{item.sku}</td><td className="text-right text-sm">{item.quantity}</td><td className="text-right text-sm">{item.received_quantity}</td><td className="text-right text-sm">{formatCurrency(item.unit_cost)}</td></tr>
                ))}</tbody>
              </table>
            </div>
            <p className="mt-4 text-right text-lg font-semibold text-dark">Total: {formatCurrency(details.total_amount)}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPurchases;
