import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Check, History, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import API from "../services/api";
import ProductImage from "../components/ProductImage";
import { formatCurrency } from "../utils/badge";
import { useLanguage } from "../context/LanguageContext";

const methodOptions = [
  { value: "increase_percentage", label: "Increase by percentage" },
  { value: "decrease_percentage", label: "Decrease by percentage" },
  { value: "increase_fixed", label: "Increase by fixed Birr amount" },
  { value: "decrease_fixed", label: "Decrease by fixed Birr amount" },
  { value: "set_price", label: "Set a specific price" },
];

const methodLabel = (method, value) => {
  const labels = {
    increase_percentage: `Increase ${value}%`,
    decrease_percentage: `Decrease ${value}%`,
    increase_fixed: `Increase ${formatCurrency(value)}`,
    decrease_fixed: `Decrease ${formatCurrency(value)}`,
    set_price: `Set price to ${formatCurrency(value)}`,
    rollback: "Rollback",
  };
  return labels[method] || method;
};

export const BulkPriceManagement = ({ categories, onPricesApplied }) => {
  const { t } = useLanguage();
  const [mode, setMode] = useState("all");
  const [brands, setBrands] = useState([]);
  const [brand, setBrand] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [search, setSearch] = useState("");
  const [candidates, setCandidates] = useState([]);
  const [candidatePage, setCandidatePage] = useState(1);
  const [candidateHasMore, setCandidateHasMore] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState({});
  const [adjustment, setAdjustment] = useState({ method: "increase_percentage", value: "" });
  const [preview, setPreview] = useState([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [applying, setApplying] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    API.get("/products/bulk-price/options")
      .then((response) => setBrands(response.data.data?.brands || []))
      .catch((err) => setError(err.response?.data?.message || t("Could not load product brands")));
  }, [t]);

  useEffect(() => {
    if (mode !== "individual") return undefined;
    let active = true;
    const timer = setTimeout(() => {
      setLoadingCandidates(true);
      API.get("/products/bulk-price/candidates", { params: { search, page: candidatePage } })
        .then((response) => {
          if (active) {
            setCandidates(response.data.data?.products || []);
            setCandidateHasMore(Boolean(response.data.data?.hasMore));
          }
        })
        .catch((err) => {
          if (active) setError(err.response?.data?.message || t("Could not load products"));
        })
        .finally(() => {
          if (active) setLoadingCandidates(false);
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [mode, search, candidatePage, t]);

  const selection = useMemo(() => {
    if (mode === "category") return { type: mode, categoryId };
    if (mode === "brand") return { type: mode, brand };
    if (mode === "price_range") return { type: mode, minPrice, maxPrice };
    if (mode === "individual") return { type: mode, productIds: Object.keys(selectedProducts) };
    return { type: "all" };
  }, [mode, categoryId, brand, minPrice, maxPrice, selectedProducts]);

  const updateInputs = (update) => {
    setPreview([]);
    setMessage("");
    setError("");
    update();
  };

  const toggleProduct = (product) => {
    updateInputs(() => setSelectedProducts((current) => {
      const next = { ...current };
      if (next[product.id]) delete next[product.id];
      else next[product.id] = product;
      return next;
    }));
  };

  const loadPreview = async () => {
    setPreviewing(true);
    setError("");
    setMessage("");
    try {
      const response = await API.post("/products/bulk-price/preview", { selection, adjustment });
      setPreview(response.data.data || []);
    } catch (err) {
      setPreview([]);
      setError(err.response?.data?.message || t("Could not preview price changes"));
    } finally {
      setPreviewing(false);
    }
  };

  const applyChanges = async () => {
    if (!preview.length || applying) return;
    if (!window.confirm(t(`Apply the new prices to ${preview.length} products? This action will be recorded in price history.`))) return;
    setApplying(true);
    setError("");
    setMessage("");
    try {
      const response = await API.post("/products/bulk-price/apply", {
        productIds: preview.map((product) => product.id),
        expectedPrices: preview.map((product) => ({ productId: product.id, currentPrice: product.selling_price })),
        adjustment,
      });
      setMessage(t(`Updated prices for ${response.data.data.count} products. Batch: ${response.data.data.batch_ref}`));
      setPreview([]);
      await onPricesApplied();
    } catch (err) {
      setError(err.response?.data?.message || t("Could not apply price changes"));
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-5 flex items-start gap-3">
          <div className="rounded-lg bg-sky-50 p-2 text-primary"><SlidersHorizontal size={20} /></div>
          <div>
            <h2 className="text-lg font-semibold text-dark">{t("Select products")}</h2>
            <p className="text-sm text-gray-500">{t("Only active products are included. Preview all changes before applying.")}</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="label">{t("Product selection")}</label>
            <select className="input" value={mode} onChange={(event) => updateInputs(() => setMode(event.target.value))}>
              <option value="all">{t("All active products")}</option>
              <option value="category">{t("Products by category")}</option>
              <option value="brand">{t("Products by brand")}</option>
              <option value="price_range">{t("Products by price range")}</option>
              <option value="individual">{t("Individually selected products")}</option>
            </select>
          </div>
          {mode === "category" && (
            <div>
              <label className="label">{t("Category")}</label>
              <select className="input" value={categoryId} onChange={(event) => updateInputs(() => setCategoryId(event.target.value))}>
                <option value="">{t("Select category")}</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </div>
          )}
          {mode === "brand" && (
            <div>
              <label className="label">{t("Brand")}</label>
              <select className="input" value={brand} onChange={(event) => updateInputs(() => setBrand(event.target.value))}>
                <option value="">{t("Select brand")}</option>
                {brands.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </div>
          )}
          {mode === "price_range" && (
            <>
              <div><label className="label">{t("Minimum price (Br)")}</label><input className="input" type="number" min="0" step="0.01" value={minPrice} onChange={(event) => updateInputs(() => setMinPrice(event.target.value))} /></div>
              <div><label className="label">{t("Maximum price (Br)")}</label><input className="input" type="number" min="0" step="0.01" value={maxPrice} onChange={(event) => updateInputs(() => setMaxPrice(event.target.value))} /></div>
            </>
          )}
        </div>

        {mode === "individual" && (
          <div className="mt-5 rounded-lg border border-gray-200">
            <div className="flex flex-col gap-3 border-b border-gray-100 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-sm">
                <Search size={17} className="absolute left-3 top-3 text-gray-400" />
                <input className="input pl-9" value={search} onChange={(event) => { setSearch(event.target.value); setCandidatePage(1); setError(""); }} placeholder={t("Search by product, SKU, or brand")} />
              </div>
              <span className="text-sm text-gray-600">{Object.keys(selectedProducts).length} {t("selected")}</span>
            </div>
            <div className="max-h-64 overflow-auto">
              {loadingCandidates ? <p className="p-4 text-sm text-gray-500">{t("Loading products...")}</p> : candidates.length ? candidates.map((product) => (
                <label key={product.id} className="flex cursor-pointer items-center gap-3 border-b border-gray-50 px-3 py-2 last:border-0 hover:bg-gray-50">
                  <input type="checkbox" checked={Boolean(selectedProducts[product.id])} onChange={() => toggleProduct(product)} className="rounded text-primary" />
                  <ProductImage src={product.image_url} alt={product.name} className="h-10 w-10 rounded object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-dark">{product.name}</span>
                    <span className="text-xs text-gray-500">{product.sku} · {product.brand}</span>
                  </span>
                  <span className="text-sm font-medium text-dark">{formatCurrency(product.selling_price)}</span>
                </label>
              )) : <p className="p-4 text-sm text-gray-500">{t("No matching active products.")}</p>}
            </div>
            <div className="flex items-center justify-between border-t border-gray-100 p-3 text-sm">
              <button type="button" disabled={candidatePage === 1 || loadingCandidates} onClick={() => setCandidatePage((page) => page - 1)} className="text-primary disabled:text-gray-300">{t("Previous")}</button>
              <span className="text-gray-500">{t("Page")} {candidatePage}</span>
              <button type="button" disabled={!candidateHasMore || loadingCandidates} onClick={() => setCandidatePage((page) => page + 1)} className="text-primary disabled:text-gray-300">{t("Next")}</button>
            </div>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="mb-4 text-lg font-semibold text-dark">{t("Price adjustment")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">{t("Adjustment method")}</label>
            <select className="input" value={adjustment.method} onChange={(event) => updateInputs(() => setAdjustment({ ...adjustment, method: event.target.value }))}>
              {methodOptions.map((option) => <option key={option.value} value={option.value}>{t(option.label)}</option>)}
            </select>
          </div>
          <div>
            <label className="label">{t(adjustment.method.endsWith("_percentage") ? "Percentage" : "Amount (Br)")}</label>
            <div className="relative">
              <input className="input pr-12" type="number" min="0" step="0.01" value={adjustment.value} onChange={(event) => updateInputs(() => setAdjustment({ ...adjustment, value: event.target.value }))} />
              <span className="absolute right-3 top-2.5 text-sm text-gray-500">{adjustment.method.endsWith("_percentage") ? "%" : "Br"}</span>
            </div>
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <button type="button" onClick={loadPreview} disabled={previewing} className="btn-primary flex items-center gap-2 disabled:opacity-60">
            <SlidersHorizontal size={17} /> {previewing ? t("Preparing preview...") : t("Preview price changes")}
          </button>
        </div>
      </section>

      {error && <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"><AlertCircle size={18} className="mt-0.5 shrink-0" />{error}</div>}
      {message && <div role="status" className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700"><Check size={18} className="mt-0.5 shrink-0" />{message}</div>}

      {preview.length > 0 && (
        <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div>
              <h2 className="text-lg font-semibold text-dark">{t("Price change preview")}</h2>
              <p className="text-sm text-gray-500">{preview.length} {t("products")} · {t(methodLabel(adjustment.method, adjustment.value))}</p>
            </div>
            <button type="button" onClick={applyChanges} disabled={applying} className="btn-primary disabled:opacity-60">
              {applying ? t("Applying...") : t("Apply Bulk Price Changes")}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="table min-w-[780px]">
              <thead><tr><th>{t("Image")}</th><th>{t("Product")}</th><th>{t("SKU")}</th><th className="text-right">{t("Current selling price")}</th><th>{t("Adjustment")}</th><th className="text-right">{t("New selling price")}</th></tr></thead>
              <tbody>
                {preview.map((product) => (
                  <tr key={product.id}>
                    <td><ProductImage src={product.image_url} alt={product.name} className="h-10 w-10 rounded object-cover" /></td>
                    <td className="font-medium text-dark">{product.name}</td>
                    <td className="text-gray-500">{product.sku}</td>
                    <td className="text-right">{formatCurrency(product.selling_price)}</td>
                    <td className="text-sm text-gray-600">{methodLabel(adjustment.method, adjustment.value)}</td>
                    <td className="text-right font-semibold text-dark">{formatCurrency(product.new_price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};

export const PriceHistory = () => {
  const { t } = useLanguage();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [workingBatch, setWorkingBatch] = useState("");
  const [error, setError] = useState("");

  const loadHistory = async () => {
    setLoading(true);
    try {
      const response = await API.get("/products/bulk-price/history");
      setEntries(response.data.data || []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || t("Could not load price history"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadHistory(); }, []);

  const batches = useMemo(() => {
    const grouped = new Map();
    entries.forEach((entry) => {
      if (!grouped.has(entry.batch_ref)) grouped.set(entry.batch_ref, []);
      grouped.get(entry.batch_ref).push(entry);
    });
    return Array.from(grouped.entries());
  }, [entries]);

  const rollback = async (batchRef) => {
    if (!window.confirm(t("Roll back this entire price batch? This will only proceed if none of its prices have since changed."))) return;
    setWorkingBatch(batchRef);
    setError("");
    try {
      await API.post(`/products/bulk-price/history/${batchRef}/rollback`);
      await loadHistory();
    } catch (err) {
      setError(err.response?.data?.message || t("Could not roll back this price batch"));
    } finally {
      setWorkingBatch("");
    }
  };

  return (
    <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-gray-100 p-4 sm:p-5">
        <div className="rounded-lg bg-sky-50 p-2 text-primary"><History size={20} /></div>
        <div>
          <h2 className="text-lg font-semibold text-dark">{t("Price History")}</h2>
          <p className="text-sm text-gray-500">{t("Every price change and rollback is recorded with its administrator and batch reference.")}</p>
        </div>
      </div>
      {error && <div role="alert" className="m-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <div className="overflow-x-auto">
        <table className="table min-w-[1000px]">
          <thead><tr><th>{t("Date and time")}</th><th>{t("Product")}</th><th>{t("Previous price")}</th><th>{t("New price")}</th><th>{t("Adjustment method")}</th><th>{t("Administrator")}</th><th>{t("Batch reference")}</th><th>{t("Rollback")}</th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan="8" className="py-8 text-center text-gray-500">{t("Loading price history...")}</td></tr> : batches.length ? batches.map(([batchRef, batchEntries]) => {
              const first = batchEntries[0];
              const canRollback = !first.rollback_of_batch_ref && first.adjustment_method !== "rollback" && !Number(first.is_rolled_back);
              return batchEntries.map((entry, index) => (
                <tr key={entry.id}>
                  <td className="whitespace-nowrap text-sm text-gray-600">{new Date(entry.created_at).toLocaleString()}</td>
                  <td><span className="font-medium text-dark">{entry.product_name || t("Product no longer available")}</span><span className="block text-xs text-gray-500">{entry.sku || "-"}</span></td>
                  <td>{formatCurrency(entry.previous_price)}</td>
                  <td className="font-medium">{formatCurrency(entry.new_price)}</td>
                  <td className="text-sm">{methodLabel(entry.adjustment_method, entry.adjustment_value)}</td>
                  <td>{entry.administrator || "-"}</td>
                  <td className="font-mono text-xs text-gray-500">{batchRef}</td>
                  <td>
                    {index === 0 && canRollback && (
                      <button type="button" onClick={() => rollback(batchRef)} disabled={workingBatch === batchRef} className="inline-flex items-center gap-1 text-sm text-primary hover:underline disabled:opacity-50">
                        <RotateCcw size={15} /> {workingBatch === batchRef ? t("Rolling back...") : t("Rollback batch")}
                      </button>
                    )}
                    {index === 0 && Number(first.is_rolled_back) === 1 && <span className="text-xs text-gray-500">{t("Rolled back")}</span>}
                    {index === 0 && first.rollback_of_batch_ref && <span className="text-xs text-gray-500">{t("Rollback record")}</span>}
                  </td>
                </tr>
              ));
            }) : <tr><td colSpan="8" className="py-8 text-center text-gray-500">{t("No price changes have been recorded.")}</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
};
