import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import API from "../../services/api";
import PageHero from "../../components/PageHero";
import ProductCard from "../../components/home/ProductCard";
import { Search, X } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";

const Products = () => {
  const [products, setProducts] = useState([]);
  const location = useLocation();
  const { t } = useLanguage();
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const category = new URLSearchParams(location.search).get("category") || "";

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (category) params.set("category", category);
    params.set("sort", "created_at");
    params.set("order", "DESC");
    params.set("limit", "100");
    API.get(`/products/public?${params}`)
      .then((r) => {
        if (active) {
          setProducts(r.data.data?.data || r.data.data || []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, category]);

  const clearSearch = () => setSearch("");

  if (loading) {
    return (
      <>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#079FE8]"></div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHero
        title="Explore Our Products"
        subtitle="Discover quality computers, laptops, and accessories at MicroTech Computers."
      />

      <section className="bg-[#071521] px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <label htmlFor="product-search" className="mb-2 block text-sm font-medium text-[#A9B9C7]">
            {t("Search products")}
          </label>
          <div className="relative max-w-2xl">
            <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#A9B9C7]" />
            <input
              id="product-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("Search by product name, brand, or SKU")}
              className="w-full rounded-xl border border-[#19384B] bg-[#102536] py-3 pl-12 pr-12 text-white placeholder:text-[#A9B9C7] focus:border-[#079FE8] focus:outline-none focus:ring-2 focus:ring-[#079FE8]/30"
            />
            {search && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label={t("Clear search")}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-[#A9B9C7] transition-colors hover:text-white"
              >
                <X size={18} />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Product grid */}
      <section className="bg-[#071521] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-bold text-white mb-1">{t("Products")} ({products.length})</h2>
              <p className="text-[#A9B9C7] text-sm">{t("Shop quality computers and accessories online.")}</p>
            </div>
            {search && (
              <button onClick={clearSearch} className="flex items-center gap-1 text-sm font-medium text-[#32B9FF] hover:text-[#079FE8]">
                {t("Clear search")} <X size={16} />
              </button>
            )}
          </div>

          {products.length === 0 ? (
            <div className="text-center py-20">
              <div className="w-16 h-16 rounded-full bg-[#102536] border border-[#19384B] flex items-center justify-center mx-auto mb-4 text-[#A9B9C7]">
                <Search size={28} />
              </div>
              <h3 className="text-lg font-semibold text-white">{t("No products found")}</h3>
              <p className="text-[#A9B9C7]">{t("Try adjusting your search.")}</p>
              <Link to="/products" onClick={clearSearch} className="mt-6 inline-block rounded-xl bg-[#079FE8] px-6 py-2.5 font-medium text-white transition-colors hover:bg-[#32B9FF]">{t("View All Products")}</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
};

export default Products;
