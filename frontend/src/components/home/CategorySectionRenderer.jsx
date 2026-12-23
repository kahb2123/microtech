import { useRef } from "react";
import { Link } from "react-router-dom";
import { getImageUrl } from "../../utils/imageUrl";
import { useLanguage } from "../../context/LanguageContext";

const CategorySectionRenderer = ({ section, settings }) => {
  const containerRef = useRef(null);
  const { t } = useLanguage();
  const items = section.items || [];
  const categories = items
    .filter((i) => i.item_type === "category" || i.name || i.slug)
    .map((i) => i.category || i);

  if (categories.length === 0) return null;

  const scrollCategories = (distance) => {
    containerRef.current?.scrollBy({ left: distance, behavior: "smooth" });
  };

  const handleWheel = (event) => {
    const container = containerRef.current;
    if (!container || event.deltaY === 0) return;

    const canScroll = event.deltaY > 0
      ? container.scrollLeft + container.clientWidth < container.scrollWidth
      : container.scrollLeft > 0;

    if (canScroll) {
      event.preventDefault();
      container.scrollBy({ left: event.deltaY, behavior: "smooth" });
    }
  };

  return (
    <section className="py-20 bg-[#071521]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-12">
          <div>
            <h2 className="text-3xl font-bold text-white mb-2">{t(section.section_title || settings?.categories_section_title?.setting_value || "Shop by Category")}</h2>
            <p className="text-[#A9B9C7]">{t(section.section_subtitle || "Browse our premium computer categories")}</p>
          </div>
          <Link to="/products" className="text-sm font-medium text-[#32B9FF] hover:text-[#079FE8] transition-colors flex items-center gap-1">
            {t("View All Categories")} <span className="text-xs">→</span>
          </Link>
        </div>

        <div className="relative">
          <div
            ref={containerRef}
            className="category-scroll flex w-full flex-nowrap gap-6 overflow-x-auto pb-8 pt-4 px-2 snap-x snap-mandatory cursor-grab active:cursor-grabbing"
            onWheel={handleWheel}
          >
            {categories.map((category) => (
              <div
                key={category.id}
                className="w-56 flex-none snap-start group cursor-pointer sm:w-60 lg:w-64"
              >
                <Link to={`/products?category=${category.slug || category.id}`} className="block">
                  <div className="w-full h-48 rounded-2xl bg-[#102536] border border-[#079FE8]/10 overflow-hidden mb-4 group-hover:border-[#079FE8]/50 transition-all flex items-center justify-center">
                    {category.image_url ? (
                      <img src={getImageUrl(category.image_url)} alt={category.name} className="w-full h-full object-contain p-4" />
                    ) : (
                      <div className="w-24 h-24 rounded-full bg-[#079FE8]/20 flex items-center justify-center text-[#32B9FF]">
                        <span className="text-2xl">📦</span>
                      </div>
                    )}
                  </div>
                  <h3 className="font-semibold text-white text-lg">{category.name}</h3>
                  <p className="text-xs text-[#A9B9C7] mt-1">{category.description ? category.description.slice(0, 60) + "..." : ""}</p>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default CategorySectionRenderer;
