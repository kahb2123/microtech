import { useEffect, useState } from "react";
import LocalizedText from "../components/LocalizedText";
import API from "../services/api";
import { Search, X } from "lucide-react";
import { formatCurrency } from "../utils/badge";
import ProductImage from "../components/ProductImage";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { BulkPriceManagement, PriceHistory } from "./BulkPriceManagement";

const emptyForm = {
  name: "",
  sku: "",
  barcode: "",
  brand: "",
  model: "",
  category_id: "",
  description: "",
  short_description: "",
  purchase_cost: "",
  selling_price: "",
  discount_price: "",
  opening_quantity: "0",
  min_stock_level: "0",
  supplier_id: "",
  warranty_period: "",
  condition: "New",
  is_featured: false,
  is_active: true,
  specifications: {},
};

const responseList = (response) => response.data.data?.data || response.data.data || [];
const decimalInputValue = (value) => {
  if (value === null || value === undefined || value === "") return "";
  const normalized = String(value).trim();
  return /^\d+(?:\.\d{1,2})?$/.test(normalized) ? normalized : "";
};

const AdminProducts = () => {
  const { t } = useLanguage();
  const { hasPermission } = useAuth();
  const canManageProducts = hasPermission("manage_products");
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [images, setImages] = useState([]);
  const [newImages, setNewImages] = useState([]);
  const [selected, setSelected] = useState(null);
  const [activeTab, setActiveTab] = useState("all");

  const loadProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("limit", "100");
      if (search) params.set("search", search);
      if (categoryFilter) params.set("category", categoryFilter);
      if (statusFilter) params.set("active", statusFilter);
      const response = await API.get(`/products?${params}`);
      setProducts(responseList(response));
    } catch (err) {
      alert(err.response?.data?.message || t("Could not load products"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    API.get("/categories")
      .then((response) => setCategories(responseList(response)))
      .catch((err) => alert(err.response?.data?.message || t("Could not load categories")));
  }, []);

  useEffect(() => {
    loadProducts();
  }, [search, categoryFilter, statusFilter]);

  const openCreate = () => {
    setActiveTab("add");
    setEditMode(false);
    setSelected(null);
    setForm({ ...emptyForm, specifications: {} });
    setImages([]);
    setNewImages([]);
    setModal(true);
  };

  const openEdit = async (product) => {
    try {
      const response = await API.get(`/products/${product.id}`);
      const details = response.data.data;
      const specifications = Object.fromEntries(
        (details.specifications || []).map((spec) => [spec.spec_key, spec.spec_value])
      );
      setEditMode(true);
      setSelected(product.id);
      setForm({
        ...emptyForm,
        name: details.name || "",
        sku: details.sku || "",
        barcode: details.barcode || "",
        brand: details.brand || "",
        model: details.model || "",
        category_id: details.category_id || "",
        description: details.description || "",
        short_description: details.short_description || "",
        purchase_cost: decimalInputValue(details.purchase_cost),
        selling_price: decimalInputValue(details.selling_price),
        discount_price: decimalInputValue(details.discount_price),
        supplier_id: details.supplier_id || "",
        warranty_period: details.warranty_period || "",
        condition: details.condition || "New",
        is_featured: Boolean(details.is_featured),
        is_active: Boolean(details.is_active),
        specifications,
      });
      setImages(details.images || []);
      setNewImages([]);
      setModal(true);
    } catch (err) {
      alert(err.response?.data?.message || t("Could not load product details"));
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    const formData = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      if (key !== "specifications") formData.append(key, value === undefined || value === null ? "" : value);
    });
    formData.append("specifications", JSON.stringify(form.specifications));
    newImages.forEach((image) => formData.append("images", image));
    if (editMode) {
      formData.delete("opening_quantity");
      formData.delete("min_stock_level");
    }

    try {
      const uploadConfig = { headers: { "Content-Type": "multipart/form-data" } };
      if (editMode) await API.put(`/products/${selected}`, formData, uploadConfig);
      else await API.post("/products", formData, uploadConfig);
      setModal(false);
      await loadProducts();
    } catch (err) {
      alert(err.response?.data?.message || t("Could not save product"));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (product) => {
    const nextStatus = !Boolean(product.is_active);
    const action = nextStatus ? "Restore" : "Archive";
    const actionPhrase = nextStatus ? "restore" : "archive";
    if (!window.confirm(`${t(`Are you sure you want to ${actionPhrase}`)} ${product.name}?`)) return;
    try {
      await API.patch(`/products/${product.id}/status`, { is_active: nextStatus });
      await loadProducts();
    } catch (err) {
      alert(err.response?.data?.message || t(`Could not ${actionPhrase} product`));
    }
  };

  const removeImage = async (imageId) => {
    try {
      await API.delete(`/products/${selected}/images/${imageId}`);
      setImages((current) => current.filter((image) => image.id !== imageId));
    } catch (err) {
      alert(err.response?.data?.message || t("Could not remove product image"));
    }
  };

  const updateSpecification = (oldKey, key, value) => {
    const specifications = { ...form.specifications };
    if (key !== oldKey) delete specifications[oldKey];
    specifications[key] = value;
    setForm({ ...form, specifications });
  };

  return (
    <div className="p-3 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-dark"><LocalizedText>Products</LocalizedText></h1>
          <p className="text-sm text-gray-500">{t("Manage product details shown on the public store.")}</p>
        </div>
      </div>

      <div role="tablist" aria-label={t("Product management sections")} className="mb-5 flex gap-1 overflow-x-auto border-b border-gray-200">
        {[
          ["all", "All Products"],
          ["add", "Add Product"],
          ["bulk-price", "Bulk Product Price Management"],
          ["price-history", "Price History"],
        ].filter(([tab]) => canManageProducts || (tab !== "bulk-price" && tab !== "price-history")).map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            onClick={() => {
              if (tab === "add") openCreate();
              else setActiveTab(tab);
            }}
            className={`whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition-colors sm:px-4 ${activeTab === tab ? "border-primary text-primary" : "border-transparent text-gray-500 hover:text-dark"}`}
          >
            {t(label)}
          </button>
        ))}
      </div>

      {activeTab === "bulk-price" && canManageProducts && <BulkPriceManagement categories={categories} onPricesApplied={loadProducts} />}
      {activeTab === "price-history" && canManageProducts && <PriceHistory />}
      {activeTab === "add" && (
        <div className="rounded-xl border border-gray-100 bg-white p-6 text-center shadow-sm">
          <h2 className="text-lg font-semibold text-dark">{t("Add a product to your catalog")}</h2>
          <p className="mt-1 text-sm text-gray-500">{t("Enter product details, pricing, images, and inventory opening quantity.")}</p>
          {canManageProducts && <button type="button" onClick={openCreate} className="btn-primary mt-4">{t("Open product form")}</button>}
        </div>
      )}

      {activeTab === "all" && <>
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search size={18} className="absolute left-3 top-3 text-gray-400" />
            <input
              className="input pl-10"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("Search products...")}
            />
          </div>
          <select className="input sm:max-w-xs" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
            <option value="">{t("All Categories")}</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
          <select className="input sm:max-w-xs" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="">{t("All Statuses")}</option>
            <option value="true">{t("Active")}</option>
            <option value="false">{t("Archived")}</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="table min-w-[900px]">
            <thead>
              <tr>
                <th>{t("Image")}</th><th>{t("Product")}</th><th>{t("SKU")}</th><th>{t("Brand / Model")}</th>
                <th>{t("Category")}</th><th className="text-right">{t("Selling Price")}</th>
                <th className="text-center">{t("Status")}</th><th className="text-right">{t("Actions")}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="8" className="py-8 text-center text-gray-500">{t("Loading products...")}</td></tr>
              ) : products.length ? products.map((product) => (
                <tr key={product.id} className="hover:bg-gray-50">
                  <td className="w-16">
                    <ProductImage
                      src={product.images?.[0]?.image_url}
                      className="h-12 w-12 rounded-lg object-cover"
                      alt={product.name}
                    />
                  </td>
                  <td className="text-sm font-medium text-dark">{product.name}</td>
                  <td className="text-sm text-gray-500">{product.sku}</td>
                  <td className="text-sm text-gray-500">{product.brand} {product.model}</td>
                  <td className="text-sm text-gray-500">{product.category_name || "-"}</td>
                  <td className="text-right text-sm font-medium text-dark">{formatCurrency(product.selling_price)}</td>
                  <td className="text-center">
                    <span className={`rounded px-2 py-1 text-xs font-medium ${product.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                      {product.is_active ? t("Active") : t("Archived")}
                    </span>
                  </td>
                  <td className="text-right text-sm">
                    {canManageProducts && (
                      <>
                        <button onClick={() => openEdit(product)} className="mr-3 text-primary hover:underline">{t("Edit")}</button>
                        <button
                          onClick={() => toggleStatus(product)}
                          className={product.is_active ? "text-red-600 hover:underline" : "text-green-700 hover:underline"}
                        >
                          {product.is_active ? t("Archive") : t("Restore")}
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              )) : (
                <tr><td colSpan="8" className="py-8 text-center text-gray-500">{t("No products match these filters.")}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      </>}

      <div className={`fixed inset-0 z-50 ${modal ? "flex" : "hidden"}`}>
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setModal(false)} />
        <div className="fixed left-1/2 top-1/2 max-h-[90vh] w-full max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-dark">{t(editMode ? "Edit Product" : "Add Product")}</h3>
              <p className="text-sm text-gray-500">
                {editMode
                  ? t("Manage existing stock in Inventory.")
                  : t("Opening quantity is added to Inventory; manage future stock changes there.")}
              </p>
            </div>
            <button type="button" onClick={() => setModal(false)} className="text-gray-400 hover:text-gray-600" aria-label="Close">
              <X size={24} />
            </button>
          </div>

          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div><label className="label">{t("Product Name *")}</label><input className="input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></div>
              <div><label className="label">SKU</label><input className="input" value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value })} /></div>
              <div><label className="label">{t("Brand *")}</label><input className="input" value={form.brand} onChange={(event) => setForm({ ...form, brand: event.target.value })} required /></div>
              <div><label className="label">{t("Model *")}</label><input className="input" value={form.model} onChange={(event) => setForm({ ...form, model: event.target.value })} required /></div>
              <div>
                <label className="label">{t("Category")} *</label>
                <select className="input" value={form.category_id} onChange={(event) => setForm({ ...form, category_id: event.target.value })} required>
                  <option value="">{t("Select category")}</option>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">{t("Condition")}</label>
                <select className="input" value={form.condition} onChange={(event) => setForm({ ...form, condition: event.target.value })}>
                  <option value="New">{t("New")}</option><option value="Used">{t("Used")}</option>
                </select>
              </div>
              {!editMode && (
                <>
                  <div>
                    <label className="label">{t("Opening Quantity")}</label>
                    <input className="input" type="number" min="0" step="1" value={form.opening_quantity} onChange={(event) => setForm({ ...form, opening_quantity: event.target.value })} />
                    <p className="mt-1 text-xs text-gray-500">{t("Starting units to add to Inventory.")}</p>
                  </div>
                  <div>
                    <label className="label">{t("Minimum Stock Level")}</label>
                    <input className="input" type="number" min="0" step="1" value={form.min_stock_level} onChange={(event) => setForm({ ...form, min_stock_level: event.target.value })} />
                  </div>
                </>
              )}
              <div>
                <label className="label">{t("Purchase Cost (Br)")}{!editMode && Number(form.opening_quantity) > 0 ? " *" : ""}</label>
                <input className="input" type="number" min="0" step="0.01" value={form.purchase_cost} onChange={(event) => setForm({ ...form, purchase_cost: event.target.value })} required={!editMode && Number(form.opening_quantity) > 0} />
                {!editMode && Number(form.opening_quantity) > 0 && <p className="mt-1 text-xs text-gray-500">{t("Required to value the opening stock.")}</p>}
              </div>
              <div><label className="label">{t("Selling Price (Br) *")}</label><input className="input" type="number" min="0" step="0.01" value={form.selling_price} onChange={(event) => setForm({ ...form, selling_price: event.target.value })} required /></div>
              <div><label className="label">{t("Discount Price (Br)")}</label><input className="input" type="number" min="0" step="0.01" value={form.discount_price || ""} onChange={(event) => setForm({ ...form, discount_price: event.target.value })} /></div>
              <div><label className="label">{t("Warranty Information")}</label><input className="input" value={form.warranty_period || ""} onChange={(event) => setForm({ ...form, warranty_period: event.target.value })} placeholder="1 year" /></div>
            </div>

            <div><label className="label">{t("Short Description")}</label><input className="input" value={form.short_description || ""} onChange={(event) => setForm({ ...form, short_description: event.target.value })} /></div>
            <div><label className="label">Description</label><textarea className="input" rows="4" value={form.description || ""} onChange={(event) => setForm({ ...form, description: event.target.value })} /></div>

            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm text-dark">
                <input type="checkbox" checked={Boolean(form.is_featured)} onChange={(event) => setForm({ ...form, is_featured: event.target.checked })} className="rounded text-primary" />
                {t("Featured product")}
              </label>
              <label className="flex items-center gap-2 text-sm text-dark">
                <input type="checkbox" checked={Boolean(form.is_active)} onChange={(event) => setForm({ ...form, is_active: event.target.checked })} className="rounded text-primary" />
                {t("Active on public website")}
              </label>
            </div>

            <div>
              <label className="label">{t("Product Images")}</label>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={(event) => {
                  const selectedFiles = Array.from(event.target.files || []);
                  if (newImages.length + selectedFiles.length > 10) {
                    alert(t("You can upload up to 10 new images at a time"));
                  } else if (selectedFiles.length) {
                    setNewImages((current) => [...current, ...selectedFiles]);
                  }
                  event.target.value = "";
                }}
                className="mt-2 block w-full text-sm text-gray-500"
              />
              <div className="mt-3 flex flex-wrap gap-3">
                {images.map((image) => (
                  <div key={image.id} className="relative h-20 w-20 overflow-hidden rounded border border-gray-200">
                    <ProductImage src={image.image_url} className="h-full w-full object-cover" alt={form.name || t("Product image")} />
                    <button type="button" onClick={() => removeImage(image.id)} className="absolute right-1 top-1 rounded-full bg-red-600 p-1 text-white" aria-label="Remove image">
                      <X size={12} />
                    </button>
                  </div>
                ))}
                {newImages.map((image) => (
                  <div key={`${image.name}-${image.lastModified}`} className="flex h-20 w-20 items-center justify-center rounded border border-dashed border-gray-300 p-2 text-center text-xs text-gray-500">
                    {image.name}
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t pt-4">
              <div className="mb-2 flex items-center justify-between">
                <label className="label mb-0">{t("Technical Specifications")}</label>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, specifications: { ...form.specifications, [`spec-${Object.keys(form.specifications).length + 1}`]: "" } })}
                  className="text-sm text-primary hover:underline"
                >
                  {t("Add specification")}
                </button>
              </div>
              <div className="space-y-2">
                {Object.entries(form.specifications).map(([key, value], index) => (
                  <div key={`${key}-${index}`} className="flex gap-2">
                    <input className="input" aria-label={t("Specification name")} value={key} onChange={(event) => updateSpecification(key, event.target.value, value)} placeholder={t("Name")} />
                    <input className="input" aria-label={t("Specification value")} value={value} onChange={(event) => updateSpecification(key, key, event.target.value)} placeholder={t("Value")} />
                    <button type="button" onClick={() => {
                      const specifications = { ...form.specifications };
                      delete specifications[key];
                      setForm({ ...form, specifications });
                    }} className="px-2 text-red-600" aria-label="Remove specification">×</button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t pt-5">
              <button type="button" onClick={() => setModal(false)} className="rounded-lg px-4 py-2 text-gray-600 hover:bg-gray-100">{t("Cancel")}</button>
              <button type="submit" disabled={saving} className="btn-primary px-6 disabled:opacity-60">{saving ? t("Saving...") : t("Save Product")}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminProducts;
