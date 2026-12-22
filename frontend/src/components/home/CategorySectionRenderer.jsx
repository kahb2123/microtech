import { Link } from "react-router-dom";

const CategorySectionRenderer = ({ section, settings }) => {
  const items = section.items || [];
  const categories = items
    .filter((i) => i.item_type === "category" || i.name || i.slug)
    .map((i) => i.category || i);

  if (categories.length === 0) return null;

  return (
    <section className="py-20 bg-[#071521]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-12">
          <div>
            <h2 className="text-3xl font-bold text-white mb-2">{section.section_title || settings?.categories_section_title?.setting_value || "Shop by Category"}</h2>
            <p className="text-[#A9B9C7]">{section.section_subtitle || "Browse our premium computer categories"}</p>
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
            <div
              key={category.id}
              className="flex-shrink-0 w-64 group cursor-pointer"
            >
              <Link to={`/products?category=${category.slug || category.id}`} className="block">
                <div className="w-full h-48 rounded-2xl bg-[#102536] border border-[#079FE8]/10 overflow-hidden mb-4 group-hover:border-[#079FE8]/50 transition-all flex items-center justify-center">
                  {category.image_url ? (
                    <img src={category.image_url} alt={category.name} className="w-full h-full object-contain p-4" />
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
    </section>
  );
};

export default CategorySectionRenderer;
