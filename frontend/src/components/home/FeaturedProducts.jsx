import { useState, useEffect } from "react";
import API from "../../services/api";
import ProductCarousel from "./ProductCarousel";

const FeaturedProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadFeatured = async () => {
      try {
        const res = await API.get("/products/public?limit=8&sort=created_at&order=DESC");
        const dataRaw = Array.isArray(res.data?.data?.data)
          ? res.data.data.data
          : Array.isArray(res.data?.data)
            ? res.data.data
            : Array.isArray(res.data)
              ? res.data
              : [];
        const data = dataRaw;
        // Prefer featured products, then fall back to all
        const featured = data.filter((p) => p.is_featured === 1 || p.is_featured === true);
        setProducts(featured.length > 0 ? featured : data);
      } catch (e) {
        console.error("Failed to load featured products", e);
      } finally {
        setLoading(false);
      }
    };

    loadFeatured();
  }, []);

  if (loading) {
    return (
      <section className="py-20 bg-[#071521]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-10">Featured Tech</h2>
          <div className="flex justify-center gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="w-24 h-32 rounded-2xl bg-[#102536] border border-[#079FE8]/10 animate-pulse"></div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return <ProductCarousel products={products} title="Featured Tech" />;
};

export default FeaturedProducts;
