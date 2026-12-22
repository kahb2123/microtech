import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import { AlertTriangle, ArrowDownToLine, ClipboardList, Plus, Search, X } from "lucide-react";
import { formatCurrency } from "../utils/badge";
import { useAuth } from "../context/AuthContext";

const adjustmentTypes = ["Manual Adjustment", "Damaged", "Lost", "Customer Return", "Supplier Return"];
const responseList = (response) => response.data.data?.data || response.data.data || [];

const AdminInventory = () => {
  const { hasPermission } = useAuth();
  const canManageInventory = hasPermission("manage_inventory");
  const [items, setItems] = useState([]);
  const [minimums, setMinimums] = useState({});
  const [summary, setSummary] = useState({});
  const [lowStock, setLowStock] = useState([]);
  const [outOfStock, setOutOfStock] = useState([]);
  const [movements, setMovements] = useState([]);
  const [search, setSearch] = useState("");
  const [productFilter, setProductFilter] = useState("");
  const [movementFilter, setMovementFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [adjustmentOpen, setAdjustmentOpen] = useState(false);
  const [form, setForm] = useState({
    product_id: "",
    movement_type: "Manual Adjustment",
    quantity: "",
    unit_cost: "",
    reason: "",
    reference_type: "",
    reference_id: "",
    reference_number: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      const movementParams = new URLSearchParams({ limit: "100" });
      if (productFilter) movementParams.set("product_id", productFilter);
      if (movementFilter) movementParams.set("movement_type", movementFilter);
      const [inventoryResponse, summaryResponse, lowResponse, outResponse, movementsResponse] = await Promise.all([
        API.get(`/inventory?${params}`),
        API.get("/inventory/summary"),
        API.get("/inventory/low-stock"),
        API.get("/inventory/out-of-stock"),
        API.get(`/inventory/movements?${movementParams}`),
      ]);
      const inventory = responseList(inventoryResponse);
      setItems(inventory);
      setMinimums(Object.fromEntries(inventory.map((item) => [item.product_id, String(item.min_stock_level)])));
      setSummary(summaryResponse.data.data || {});
      setLowStock(responseList(lowResponse));
      setOutOfStock(responseList(outResponse));
      setMovements(responseList(movementsResponse));
    } catch (err) {
      alert(err.response?.data?.message || "Could not load inventory");
    } finally {
      setLoading(false);
    }
  }, [search, productFilter, movementFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const saveAdjustment = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await API.post("/inventory/adjustments", {
        ...form,
        quantity: Number(form.quantity),
        unit_cost: form.unit_cost === "" ? undefined : Number(form.unit_cost),
        reference_id: form.reference_id ? Number(form.reference_id) : undefined,
      });
      setForm({
        product_id: "",
        movement_type: "Manual Adjustment",
        quantity: "",
        unit_cost: "",
        reason: "",
        reference_type: "",
        reference_id: "",
        reference_number: "",
      });
      setAdjustmentOpen(false);
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Could not record inventory adjustment");
    } finally {
      setSaving(false);
    }
  };

  const saveMinimum = async (item) => {
    const min_stock_level = Number(minimums[item.product_id]);
    if (!Number.isInteger(min_stock_level) || min_stock_level < 0) {
      alert("Minimum stock level must be a non-negative whole number");
      return;
    }
    try {
      await API.patch(`/inventory/${item.product_id}/minimum`, { min_stock_level });
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Could not update minimum stock level");
    }
  };

  const manualAdjustmentHelp = form.movement_type === "Manual Adjustment"
    ? "Use a positive quantity to add stock or a negative quantity to remove stock."
    : form.movement_type === "Customer Return"
      ? "Returned items are added back to available stock."
      : "This movement removes units from available stock.";
  const selectedProduct = items.find((item) => String(item.product_id) === String(form.product_id));
  const addsStock = form.movement_type === "Customer Return" ||
    (form.movement_type === "Manual Adjustment" && Number(form.quantity) > 0);
  const unitCostRequired = addsStock && Number(selectedProduct?.quantity_on_hand) === 0;

  return (
    <div className="p-3 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-dark">Inventory</h1>
          <p className="text-sm text-gray-500">Authoritative stock, reservations, movements, and valuation. Purchase orders add stock only after they are received.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link to="/admin/purchases" className="btn-outline flex items-center justify-center gap-2 px-4">
            <ArrowDownToLine size={17} /> Receive Purchase
          </Link>
          {canManageInventory && (
            <button onClick={() => setAdjustmentOpen(true)} className="btn-primary flex items-center justify-center gap-2">
              <Plus size={18} /> Stock Adjustment
            </button>
          )}
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          ["Products", summary.product_count || 0, "text-dark"],
          ["On Hand", summary.quantity_on_hand || 0, "text-dark"],
          ["Reserved", summary.quantity_reserved || 0, "text-amber-600"],
          ["Available", summary.available_quantity || 0, "text-primary"],
          ["Inventory Value", formatCurrency(summary.inventory_value || 0), "text-dark"],
        ].map(([label, value, color]) => (
          <div key={label} className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
            <div className={`text-2xl font-bold ${color}`}>{value}</div>
            <div className="text-sm text-gray-500">{label}</div>
          </div>
        ))}
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <section className="overflow-hidden rounded-xl border border-amber-100 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-amber-100 bg-amber-50 px-4 py-3">
            <h2 className="flex items-center gap-2 font-semibold text-amber-900"><AlertTriangle size={17} /> Low Stock</h2>
            <span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-800">{lowStock.length}</span>
          </div>
          <div className="max-h-56 overflow-y-auto">
            {lowStock.length ? lowStock.map((item) => (
              <div key={item.product_id} className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-2 last:border-b-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-dark">{item.name}</p>
                  <p className="text-xs text-gray-500">{item.sku}</p>
                </div>
                <p className="whitespace-nowrap text-sm text-amber-700">{item.available_quantity} / {item.min_stock_level} min</p>
              </div>
            )) : <p className="px-4 py-5 text-sm text-gray-500">No low-stock products.</p>}
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-red-100 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-red-100 bg-red-50 px-4 py-3">
            <h2 className="flex items-center gap-2 font-semibold text-red-800"><AlertTriangle size={17} /> Out of Stock</h2>
            <span className="rounded-full bg-red-100 px-2 py-1 text-xs font-medium text-red-700">{outOfStock.length}</span>
          </div>
          <div className="max-h-56 overflow-y-auto">
            {outOfStock.length ? outOfStock.map((item) => (
              <div key={item.product_id} className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-2 last:border-b-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-dark">{item.name}</p>
                  <p className="text-xs text-gray-500">{item.sku}</p>
                </div>
                <p className="whitespace-nowrap text-sm text-red-700">{item.quantity_on_hand} on hand / {item.quantity_reserved} reserved</p>
              </div>
            )) : <p className="px-4 py-5 text-sm text-gray-500">No out-of-stock products.</p>}
          </div>
        </section>
      </div>

      <section className="mb-6 overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="flex items-center gap-2 font-semibold text-dark"><ClipboardList size={18} /> Stock Report</h2>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search size={17} className="absolute left-3 top-3 text-gray-400" />
              <input className="input pl-9 sm:w-64" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search inventory..." />
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="table min-w-[1050px]">
            <thead>
              <tr><th>Product</th><th>SKU</th><th>Category</th><th className="text-right">On Hand</th><th className="text-right">Reserved</th><th className="text-right">Available</th><th className="text-right">Minimum</th><th className="text-right">Avg. Cost</th><th className="text-right">Value</th><th>Status</th></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="10" className="py-8 text-center text-gray-500">Loading inventory...</td></tr>
              ) : items.length ? items.map((item) => (
                <tr key={item.product_id} className="hover:bg-gray-50">
                  <td className="text-sm font-medium text-dark">
                    {item.name}
                    {!item.is_active && <span className="ml-2 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-normal text-gray-500">Archived</span>}
                  </td>
                  <td className="text-sm text-gray-500">{item.sku}</td>
                  <td className="text-sm text-gray-500">{item.category_name || "-"}</td>
                  <td className="text-right text-sm">{item.quantity_on_hand}</td>
                  <td className="text-right text-sm text-amber-700">{item.quantity_reserved}</td>
                  <td className="text-right text-sm font-semibold text-dark">{item.available_quantity}</td>
                  <td>
                    <div className="flex items-center justify-end gap-2">
                      <input
                        aria-label={`Minimum stock for ${item.name}`}
                        className="input w-20 py-1 text-right"
                        type="number"
                        min="0"
                        step="1"
                        value={minimums[item.product_id] ?? item.min_stock_level}
                        onChange={(event) => setMinimums((current) => ({ ...current, [item.product_id]: event.target.value }))}
                      />
                      {Number(minimums[item.product_id]) !== Number(item.min_stock_level) && (
                        <button onClick={() => saveMinimum(item)} className="text-xs text-primary hover:underline">Save</button>
                      )}
                    </div>
                  </td>
                  <td className="text-right text-sm">{formatCurrency(item.average_unit_cost)}</td>
                  <td className="text-right text-sm">{formatCurrency(item.inventory_value)}</td>
                  <td><span className={`rounded px-2 py-1 text-xs ${item.available_quantity <= 0 ? "bg-red-100 text-red-700" : item.available_quantity <= item.min_stock_level ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-700"}`}>{item.available_quantity <= 0 ? "Out" : item.available_quantity <= item.min_stock_level ? "Low" : "In Stock"}</span></td>
                </tr>
              )) : (
                <tr><td colSpan="10" className="py-8 text-center text-gray-500">No inventory records found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-dark">Stock Movement History</h2>
            <p className="text-xs text-gray-500">Receipts, sales, returns, adjustments, losses, and reservations.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <select className="input sm:max-w-xs" value={productFilter} onChange={(event) => setProductFilter(event.target.value)}>
              <option value="">All Products</option>
              {items.map((item) => <option key={item.product_id} value={item.product_id}>{item.name}</option>)}
            </select>
            <select className="input sm:max-w-xs" value={movementFilter} onChange={(event) => setMovementFilter(event.target.value)}>
              <option value="">All Movements</option>
              {["Purchase", "Sale", "Customer Return", "Supplier Return", "Manual Adjustment", "Damaged", "Lost", "Reserved", "Released Reservation"].map((type) => <option key={type}>{type}</option>)}
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="table min-w-[950px]">
            <thead><tr><th>Date</th><th>Product</th><th>Movement</th><th className="text-right">Qty</th><th className="text-right">On Hand</th><th>Reference</th><th>Reason</th><th>Employee</th></tr></thead>
            <tbody>
              {movements.length ? movements.map((movement) => (
                <tr key={movement.id}>
                  <td className="text-sm text-gray-500">{new Date(movement.created_at).toLocaleString()}</td>
                  <td className="text-sm font-medium text-dark">{movement.product_name} <span className="text-xs text-gray-500">{movement.sku}</span></td>
                  <td className="text-sm">{movement.movement_type}</td>
                  <td className="text-right text-sm">{movement.quantity}</td>
                  <td className="text-right text-sm">{movement.previous_quantity} → {movement.new_quantity}</td>
                  <td className="text-sm text-gray-500">{movement.reference_number || movement.reference_type || "-"}</td>
                  <td className="max-w-xs truncate text-sm text-gray-500">{movement.reason || "-"}</td>
                  <td className="text-sm text-gray-500">{movement.employee_name || "System"}</td>
                </tr>
              )) : (
                <tr><td colSpan="8" className="py-8 text-center text-gray-500">No stock movements found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {adjustmentOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <button type="button" className="fixed inset-0 bg-black/50" onClick={() => setAdjustmentOpen(false)} aria-label="Close adjustment dialog" />
          <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-dark">Stock Adjustment</h3>
                <p className="text-sm text-gray-500">Every adjustment is recorded with its employee and reference.</p>
              </div>
              <button type="button" onClick={() => setAdjustmentOpen(false)} aria-label="Close" className="text-gray-400"><X size={22} /></button>
            </div>
            <form onSubmit={saveAdjustment} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="label">Product *</label>
                  <select className="input" value={form.product_id} onChange={(event) => setForm({ ...form, product_id: event.target.value })} required>
                    <option value="">Select product</option>
                    {items.map((item) => <option key={item.product_id} value={item.product_id}>{item.name} ({item.sku})</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Movement Type *</label>
                  <select className="input" value={form.movement_type} onChange={(event) => setForm({ ...form, movement_type: event.target.value })}>
                    {adjustmentTypes.map((type) => <option key={type}>{type}</option>)}
                  </select>
                </div>
                <div><label className="label">Quantity *</label><input className="input" type="number" step="1" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} required /></div>
                <div>
                  <label className="label">Unit Cost (Br){unitCostRequired ? " *" : ""}</label>
                  <input className="input" type="number" min="0" step="0.01" value={form.unit_cost} onChange={(event) => setForm({ ...form, unit_cost: event.target.value })} required={unitCostRequired} />
                  {unitCostRequired && <p className="mt-1 text-xs text-gray-500">Required because this product has no current stock.</p>}
                </div>
                <div><label className="label">Reference Type</label><input className="input" value={form.reference_type} onChange={(event) => setForm({ ...form, reference_type: event.target.value })} placeholder="Return, count, claim..." /></div>
                <div><label className="label">Reference ID</label><input className="input" type="number" min="1" value={form.reference_id} onChange={(event) => setForm({ ...form, reference_id: event.target.value })} /></div>
                <div><label className="label">Reference Number</label><input className="input" value={form.reference_number} onChange={(event) => setForm({ ...form, reference_number: event.target.value })} /></div>
                <div className="sm:col-span-2"><label className="label">Reason *</label><textarea className="input" rows="2" value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} required /></div>
              </div>
              <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">{manualAdjustmentHelp} Purchase receiving is done from the Purchases module.</p>
              <div className="flex justify-end gap-3 border-t pt-4">
                <button type="button" onClick={() => setAdjustmentOpen(false)} className="rounded-lg px-4 py-2 text-gray-600 hover:bg-gray-100">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary px-5 disabled:opacity-60">{saving ? "Saving..." : "Record Movement"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminInventory;
