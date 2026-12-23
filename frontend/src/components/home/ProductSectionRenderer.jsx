import { Link } from "react-router-dom";
import ProductCard from "./ProductCard";
import { useLanguage } from "../../context/LanguageContext";

const ProductSectionRenderer = ({ section, settings }) => {
  const { t } = useLanguage();
  const items = section.items || [];
  const products = items
    .filter((i) => i.item_type === "product" || i.product || i.selling_price !== undefined)
    .map((i) => i.product || i)
    .filter(Boolean);

  if (products.length === 0) return null;

  const limit = section.display_limit || settings?.products_section_limit?.setting_value || 8;
  const displayProducts = products.slice(0, parseInt(limit, 10) || 8);

  return (
    <section className="py-20 bg-[#071521]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h2 className="text-3xl font-bold text-white mb-2">{t(section.section_title || settings?.products_section_title?.setting_value || "Featured Products")}</h2>
            <p className="text-[#A9B9C7]">{t(section.section_subtitle || "Handpicked tech essentials for you")}</p>
          </div>
          <Link to="/products" className="text-sm font-medium text-[#32B9FF] hover:text-[#079FE8] transition-colors flex items-center gap-1">
            {t("View All")} <span className="text-xs">→</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {displayProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProductSectionRenderer;
