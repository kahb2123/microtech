import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import API from "../../services/api";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Hero from "../../components/Hero";
import { Search, Filter, SortAsc, SortDesc, ChevronLeft } from "lucide-react";
import { useCart } from "../../hooks/useCart";
import { toast } from "react-hot-toast";
import ProductImage from "../../components/ProductImage";

const Products = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [filters, setFilters] = useState({ search: "", category: "", brand: "", minPrice: "", maxPrice: "", availability: "", sort: "created_at", order: "DESC" });
  const [loading, setLoading] = useState(true);
  const { add } = useCart();

  useEffect(() => {
    API.get("/categories").then((r) => setCategories(r.data.data || r.data));
    API.get("/products/public?limit=0").then((r) => {
      const products = r.data.data?.data || r.data.data || [];
      const b = [...new Set(products.map((p) => p.brand))];
      setBrands(b);
    });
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
    API.get(`/products/public?${params}`).then((r) => {
      setProducts(r.data.data?.data || r.data.data || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [filters]);

  return (
    <div className="min-h-screen bg-light">
      <Navbar />
      <Hero
        title="Products"
        subtitle="Browse our collection of quality computers, laptops, accessories, and more at MicroTech Computers."
        buttons={[
          { label: "Shop All", to: "/products", primary: true },
          { label: "Contact Us", to: "/contact", primary: false },
        ]}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-6">
          <aside className="lg:w-72 flex-shrink-0 space-y-6">
            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
              <h3 className="font-semibold text-dark mb-4 flex items-center gap-2"><Filter size={18} className="text-primary" /> Filters</h3>
              <div className="space-y-4">
                <div>
                  <label className="label">Search</label>
                  <input className="input" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} placeholder="Product name or brand" />
                </div>
                <div>
                  <label className="label">Category</label>
                  <select className="input" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
                    <option value="">All categories</option>
                    {categories.map((c) => (c.name ? <option key={c.id} value={c.id}>{c.name}</option> : null))}
                  </select>
                </div>
                <div>
                  <label className="label">Brand</label>
                  <select className="input" value={filters.brand} onChange={(e) => setFilters({ ...filters, brand: e.target.value })}>
                    <option value="">All brands</option>
                    {brands.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Min price (Br)</label>
                    <input className="input" type="number" value={filters.minPrice} onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">Max price (Br)</label>
                    <input className="input" type="number" value={filters.maxPrice} onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="label">Availability</label>
                  <select className="input" value={filters.availability} onChange={(e) => setFilters({ ...filters, availability: e.target.value })}>
                    <option value="">All</option>
                    <option value="in_stock">In Stock</option>
                    <option value="out_of_stock">Out of Stock</option>
                  </select>
                </div>
                <div>
                  <label className="label">Sort by</label>
                  <select className="input" value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })}>
                    <option value="created_at">Newest</option>
                    <option value="selling_price">Price</option>
                    <option value="name">Name</option>
                  </select>
                </div>
                <div>
                  <label className="label">Order</label>
                  <select className="input" value={filters.order} onChange={(e) => setFilters({ ...filters, order: e.target.value })}>
                    <option value="DESC">Descending</option>
                    <option value="ASC">Ascending</option>
                  </select>
                </div>
              </div>
            </div>
          </aside>

          <div className="flex-1">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-dark">Products ({products.length})</h2>
                <p className="text-gray-500 text-sm">Shop quality computers and accessories online.</p>
              </div>
              <div className="flex items-center gap-2">
                <button className="btn-ghost text-primary font-medium" onClick={() => setFilters({ ...filters, search: "", category: "", brand: "", minPrice: "", maxPrice: "", availability: "" })}>
                  <ChevronLeft size={16} /> Clear filters
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.length === 0 ? (
                <div className="col-span-full text-center py-20">
                  <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4 text-gray-400">
                    <Search size={28} />
                  </div>
                  <h3 className="text-lg font-semibold text-dark">No products found</h3>
                  <p className="text-gray-500">Try adjusting your search or filters.</p>
                </div>
              ) : (
                products.map((p) => (
                  <div key={p.id} className="card group">
                    {p.images?.[0] ? (
                      <ProductImage src={p.images[0].image_url} alt={p.name} className="h-48 w-full object-cover bg-gray-100" />
                    ) : (
                      <div className="h-48 bg-gray-100 flex items-center justify-center text-gray-400">No Image</div>
                    )}
                    <div className="p-5">
                      <div className="flex justify-between items-start mb-1">
                        <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded">{p.condition}</span>
                        <span className={`text-xs font-medium ${p.available_quantity > 0 ? "text-green-600" : "text-red-600"}`}>{p.available_quantity > 0 ? "In Stock" : "Out of Stock"}</span>
                      </div>
                      <Link to={`/products/${p.id}`} className="block mb-2 line-clamp-1">
                        <h3 className="font-semibold text-dark group-hover:text-primary">{p.name}</h3>
                      </Link>
                      <p className="text-xs text-gray-500 mb-3">{p.brand}</p>
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-lg font-bold text-dark">Br {Number(p.selling_price).toLocaleString()}</span>
                      </div>
                      <button
                        onClick={() => add(p)}
                        disabled={p.available_quantity <= 0}
                        className={`w-full py-2.5 rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed ${p.available_quantity > 0 ? "bg-primary text-white hover:bg-secondary" : "bg-gray-200 text-gray-400"}`}
                      >
                        Add to Cart
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Products;
