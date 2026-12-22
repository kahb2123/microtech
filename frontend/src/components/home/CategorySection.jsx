import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import API from "../../services/api";
import CategoryCard from "./CategoryCard";
import ProductImage from "./ProductImage";

const CATEGORY_ORDER = [
  "Laptops",
  "Desktop Computers",
  "Monitors",
  "Keyboards & Mice",
  "Headphones & Audio",
  "Storage Devices",
  "Networking Devices",
  "Computer Accessories",
];

const CategorySection = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const [catRes, prodRes] = await Promise.all([
          API.get("/categories"),
          API.get("/products/public?limit=0"),
        ]);

        const catList = Array.isArray(catRes.data?.data?.data)
          ? catRes.data.data.data
          : Array.isArray(catRes.data?.data)
            ? catRes.data.data
            : Array.isArray(catRes.data)
              ? catRes.data
              : [];
        const productsRaw = Array.isArray(prodRes.data?.data?.data)
          ? prodRes.data.data.data
          : Array.isArray(prodRes.data?.data)
            ? prodRes.data.data
            : Array.isArray(prodRes.data)
              ? prodRes.data
              : [];
        const products = productsRaw;

        // Build category -> first primary product image mapping
        const catMap = {};
        products.forEach((p) => {
          const catName = p.category_name || p.category;
          if (catName && !catMap[catName] && p.images?.[0]) {
            catMap[catName] = p.images[0].image_url;
          }
        });

        // Attach image_url to categories, ordered as specified
        const ordered = CATEGORY_ORDER.map((name) => {
          const cat = catList.find((c) => c.name === name);
          return cat ? { ...cat, image_url: cat.image_url || catMap[name] } : null;
        }).filter(Boolean);

        setCategories(ordered);
      } catch (e) {
        console.error("Failed to load categories", e);
      } finally {
        setLoading(false);
      }
    };

    loadCategories();
  }, []);

  const scrollLeftBtn = () => {
    const container = document.getElementById("category-scroll-container");
    if (container) container.scrollBy({ left: -300, behavior: "smooth" });
  };

  const scrollRightBtn = () => {
    const container = document.getElementById("category-scroll-container");
    if (container) container.scrollBy({ left: 300, behavior: "smooth" });
  };

  if (loading) {
    return (
      <section className="py-20 bg-[#071521]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-12 text-center">Shop by Category</h2>
          <div className="flex justify-center gap-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="w-8 h-8 rounded-full bg-[#102536] animate-pulse"></div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-20 bg-[#071521]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-12">
          <div>
            <h2 className="text-3xl font-bold text-white mb-2">Shop by Category</h2>
            <p className="text-[#A9B9C7]">Browse our premium computer categories</p>
          </div>
          <Link to="/products" className="text-sm font-medium text-[#32B9FF] hover:text-[#079FE8] transition-colors flex items-center gap-1">
            View All Categories <span className="text-xs">→</span>
          </Link>
        </div>

        <div
          id="category-scroll-container"
          className="category-scroll flex gap-6 overflow-x-auto pb-8 snap-x snap-mandatory"
          onWheel={(e) => {
            if (e.deltaY === 0) return;
            e.preventDefault();
            e.currentTarget.scrollBy({ left: e.deltaY, behavior: "smooth" });
          }}
        >
          {categories.map((category) => (
            <CategoryCard
              key={category.id}
              category={category}
              fallbackImage="/uploads/laptop-dell-xps-1.jpg"
            />
          ))}
        </div>

        {/* Scroll arrows overlay */}
        <div className="absolute inset-y-0 left-0 flex items-center justify-between w-full pointer-events-none">
          <button
            onClick={scrollLeftBtn}
            className="pointer-events-auto absolute left-0 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-[#102536] border border-[#079FE8]/40 flex items-center justify-center text-[#32B9FF] hover:bg-[#079FE8] hover:text-white transition-all z-10 shadow-lg"
          >
            <span className="text-lg font-bold">‹</span>
          </button>
          <button
            onClick={scrollRightBtn}
            className="pointer-events-auto absolute right-0 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-[#102536] border border-[#079FE8]/40 flex items-center justify-center text-[#32B9FF] hover:bg-[#079FE8] hover:text-white transition-all z-10 shadow-lg"
          >
            <span className="text-lg font-bold">›</span>
          </button>
        </div>
      </div>
    </section>
  );
};

export default CategorySection;
