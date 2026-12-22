import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import API from "../../services/api";
import ProductMedia from "../../components/ProductMedia";
import PageHero from "../../components/PageHero";
import { useCart } from "../../hooks/useCart";
import { toast } from "react-hot-toast";
import { Search, Filter, ChevronLeft, X } from "lucide-react";

const Products = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [filters, setFilters] = useState({
    search: "", category: "", brand: "", minPrice: "", maxPrice: "", availability: "", sort: "created_at", order: "DESC"
  });
  const [loading, setLoading] = useState(true);
  const [filterOpen, setFilterOpen] = useState(false);
  const { add } = useCart();

  const location = useLocation();

  useEffect(() => {
    const loadMeta = async () => {
      try {
        const [catRes, prodRes] = await Promise.all([
          API.get("/categories"),
          API.get("/products/public?limit=0"),
        ]);
        const catList = catRes.data.data?.data || catRes.data || [];
        const prodList = prodRes.data.data?.data || prodRes.data.data || [];
        setCategories(catList);
        setBrands([...new Set(prodList.map((p) => p.brand).filter(Boolean))]);
      } catch (e) {
        console.error("Failed to load product metadata", e);
      }
    };
    loadMeta();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.search) params.set("search", filters.search);
    if (filters.category) params.set("category", filters.category);
    if (filters.brand) params.set("brand", filters.brand);
    if (filters.minPrice) params.set("minPrice", filters.minPrice);
    if (filters.maxPrice) params.set("maxPrice", filters.maxPrice);
    if (filters.availability) params.set("availability", filters.availability);
    params.set("sort", filters.sort);
    params.set("order", filters.order);
    params.set("limit", "100");
    API.get(`/products/public?${params}`)
      .then((r) => {
        setProducts(r.data.data?.data || r.data.data || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [filters]);

  const activeFilterCount = Object.values(filters).filter((v) => v !== "" && v !== "created_at" && v !== "DESC").length;

  const addToCart = (p) => {
    add(p);
    toast.success("Added to cart");
  };

  const responseList = (response) => response.data.data?.data || response.data.data || [];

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
        actions={
          <button
            onClick={() => setFilterOpen(!filterOpen)}
            className="flex shrink-0 items-center gap-2 rounded-xl border border-white/30 bg-[#102536]/70 px-5 py-2.5 text-sm font-medium text-white transition-all hover:border-[#079FE8]"
          >
            <Filter size={18} />
            {activeFilterCount > 0 ? <span>{activeFilterCount} filters</span> : "Filters"}
          </button>
        }
      />

      {/* Mobile filter panel */}
      {filterOpen && (
        <div className="fixed inset-0 z-50 bg-[#071521]/95 backdrop-blur-md">
          <div className="absolute top-0 right-0 p-4">
            <button onClick={() => setFilterOpen(false)} className="text-[#A9B9C7] hover:text-white">
              <X size={24} />
            </button>
          </div>
          <div className="max-w-lg mx-auto mt-10 px-6">
            <h2 className="text-2xl font-bold text-white mb-6">Filters</h2>
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-[#A9B9C7] mb-2">Search</label>
                <input className="w-full px-4 py-2 rounded-xl bg-[#102536] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} placeholder="Product name or brand" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#A9B9C7] mb-2">Category</label>
                <select className="w-full px-4 py-2 rounded-xl bg-[#102536] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
                  <option value="">All categories</option>
                  {categories.map((c) => (c.name ? <option key={c.id} value={c.id}>{c.name}</option> : null))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#A9B9C7] mb-2">Brand</label>
                <select className="w-full px-4 py-2 rounded-xl bg-[#102536] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={filters.brand} onChange={(e) => setFilters({ ...filters, brand: e.target.value })}>
                  <option value="">All brands</option>
                  {brands.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#A9B9C7] mb-2">Min price (Br)</label>
                  <input className="w-full px-4 py-2 rounded-xl bg-[#102536] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" type="number" value={filters.minPrice} onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#A9B9C7] mb-2">Max price (Br)</label>
                  <input className="w-full px-4 py-2 rounded-xl bg-[#102536] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" type="number" value={filters.maxPrice} onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#A9B9C7] mb-2">Availability</label>
                <select className="w-full px-4 py-2 rounded-xl bg-[#102536] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={filters.availability} onChange={(e) => setFilters({ ...filters, availability: e.target.value })}>
                  <option value="">All</option>
                  <option value="in_stock">In Stock</option>
                  <option value="out_of_stock">Out of Stock</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#A9B9C7] mb-2">Sort by</label>
                <select className="w-full px-4 py-2 rounded-xl bg-[#102536] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })}>
                  <option value="created_at">Newest</option>
                  <option value="selling_price">Price</option>
                  <option value="name">Name</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#A9B9C7] mb-2">Order</label>
                <select className="w-full px-4 py-2 rounded-xl bg-[#102536] border border-[#19384B] text-white focus:border-[#079FE8] focus:outline-none" value={filters.order} onChange={(e) => setFilters({ ...filters, order: e.target.value })}>
                  <option value="DESC">Descending</option>
                  <option value="ASC">Ascending</option>
                </select>
              </div>
            </div>
            <div className="mt-8 flex gap-3">
              <button onClick={() => setFilters({ search: "", category: "", brand: "", minPrice: "", maxPrice: "", availability: "", sort: "created_at", order: "DESC" })} className="flex-1 py-3 rounded-xl border border-[#19384B] bg-[#102536]/50 text-[#A9B9C7] font-medium hover:bg-[#102536] transition-colors">Clear All</button>
              <button onClick={() => setFilterOpen(false)} className="flex-1 py-3 rounded-xl bg-[#079FE8] text-white font-medium hover:bg-[#32B9FF] transition-colors">Apply Filters</button>
            </div>
          </div>
        </div>
      )}

      {/* Product grid */}
      <section className="bg-[#071521] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-bold text-white mb-1">Products ({products.length})</h2>
              <p className="text-[#A9B9C7] text-sm">Shop quality computers and accessories online.</p>
            </div>
            {activeFilterCount > 0 && (
              <button onClick={() => setFilters({ search: "", category: "", brand: "", minPrice: "", maxPrice: "", availability: "", sort: "created_at", order: "DESC" })} className="text-sm font-medium text-[#32B9FF] hover:text-[#079FE8] flex items-center gap-1">
                Clear filters <X size={16} />
              </button>
            )}
          </div>

          {products.length === 0 ? (
            <div className="text-center py-20">
              <div className="w-16 h-16 rounded-full bg-[#102536] border border-[#19384B] flex items-center justify-center mx-auto mb-4 text-[#A9B9C7]">
                <Search size={28} />
              </div>
              <h3 className="text-lg font-semibold text-white">No products found</h3>
              <p className="text-[#A9B9C7]">Try adjusting your search or filters.</p>
              <Link to="/products" className="mt-6 inline-block px-6 py-2.5 bg-[#079FE8] text-white rounded-xl font-medium hover:bg-[#32B9FF] transition-colors">Reset Filters</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((p) => (
                <div key={p.id} className="group relative flex flex-col h-full overflow-hidden">
                  <div className="absolute inset-0 bg-[#102536] border border-[#19384B] rounded-2xl transition-all duration-300 group-hover:border-[#079FE8]/50 group-hover:shadow-[0_0_40px_rgba(7,159,232,0.15)]"></div>
                  <ProductMedia product={p} />
                  <div className="z-10 flex-1 flex flex-col p-4">
                    <Link to={`/products/${p.id}`} className="block">
                      <h3 className="text-sm font-semibold text-white mb-1 line-clamp-1 group-hover:text-[#32B9FF] transition-colors">{p.name}</h3>
                      <p className="text-[11px] text-[#A9B9C7] mb-3 font-light">{p.brand} {p.model}</p>
                    </Link>
                    <div className="flex items-baseline gap-2 mb-3">
                      <span className="text-lg font-bold text-[#079FE8]">Br {Number(p.discount_price ?? p.selling_price).toLocaleString()}</span>
                      {p.discount_price && <span className="text-sm text-[#A9B9C7] line-through">Br {Number(p.selling_price).toLocaleString()}</span>}
                    </div>
                    <div className="flex items-center justify-between mb-3 text-[11px]">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${(p.available_quantity ?? p.stock_quantity ?? 0) > 0 ? "bg-[#ECFDF5] text-[#10B981]" : "bg-[#FEF2F2] text-[#EF4444]"} font-medium`}>
                        {(p.available_quantity ?? p.stock_quantity ?? 0) > 0 ? "In Stock" : "Out of Stock"}
                      </span>
                    </div>
                    <button
                      onClick={() => addToCart(p)}
                      disabled={(p.available_quantity ?? p.stock_quantity ?? 0) <= 0}
                      className="w-full py-3 rounded-xl font-semibold text-[#0B8AE6] bg-[#EAF5FE] hover:bg-[#0B8AE6] hover:text-white hover:shadow-[0_0_20px_rgba(11,138,230,0.2)] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="5" r="1"/><path d="M21 12a9 9 0 0 1-9 9m9-9a9 9 0 0 0-9-9"/><path d="M21 12a9 9 0 0 1-9 9m9-9a9 9 0 0 0-9-9"/><line x1="12" y1="7" x2="12" y2="12"/><line x1="12" y1="17" x2="12" y2="12"/></svg>
                      Add to Cart
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
};

export default Products;
