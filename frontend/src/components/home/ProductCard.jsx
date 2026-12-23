import { useLocation, useNavigate } from "react-router-dom";
import { Heart, ShoppingCart, Star } from "lucide-react";
import ProductMedia from "../ProductMedia";
import { useCart } from "../../hooks/useCart";
import { toast } from "react-hot-toast";
import { useLanguage } from "../../context/LanguageContext";

const ProductCard = ({ product, className = "" }) => {
  const { add } = useCart();
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = location.pathname.startsWith("/admin");

  const isInStock = (product.available_quantity ?? product.stock_quantity ?? 0) > 0;
  const rating = product.rating || 0;
  const hasRating = (product.rating_count ?? 0) > 0;

  const addToCart = () => {
    if (isAdmin) return;
    add({ ...product, quantity: 1 });
    toast.success("Added to cart");
  };

  const openProduct = () => navigate(`/products/${product.id}`);

  return (
    <article
      role="link"
      tabIndex={0}
      aria-label={`View ${product.name} details`}
      onClick={openProduct}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openProduct();
        }
      }}
      className={`group relative flex h-full cursor-pointer flex-col overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#079FE8] ${className}`}
    >
      {/* Card background with subtle glow */}
      <div className="absolute inset-0 bg-white border border-[#E2E8F0] rounded-2xl transition-all duration-300 group-hover:border-[#0B8AE6]/50 group-hover:shadow-[0_0_40px_rgba(11,138,230,0.15)]"></div>

      {/* Image container */}
      <ProductMedia product={product}>
        {/* Wishlist heart */}
        <button
          type="button"
          onClick={(event) => event.stopPropagation()}
          aria-label={`Add ${product.name} to wishlist`}
          className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white border border-[#E2E8F0] text-[#64748B] flex items-center justify-center text-xs hover:text-[#EF4444] active:text-[#EF4444] transition-all z-20"
        >
          <Heart size={18} />
        </button>
        {/* Stock badge */}
        {!isInStock && (
          <div className="absolute bottom-3 left-3 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FEF2F2] text-[#EF4444] text-xs font-semibold border border-[#E2E8F0]">
            Out of Stock
          </div>
        )}
        {/* Discount badge */}
        {product.discount_price && (
          <div className="absolute top-3 left-3 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EF4444] text-white text-xs font-semibold border border-[#EF4444]">
            <span className="text-[10px] uppercase tracking-wider">-{Math.round(((product.selling_price - product.discount_price) / product.selling_price) * 100)}%</span>
          </div>
        )}
      </ProductMedia>

      <div className="z-10 flex-1 flex flex-col p-4">
        <h3 className="text-sm font-semibold text-white mb-1 line-clamp-1 group-hover:text-[#32B9FF] transition-colors">
          {product.name}
        </h3>
        <p className="text-[11px] text-[#A9B9C7] mb-3 font-light">
          {product.brand} {product.model}
        </p>

        <div className="flex items-baseline gap-2 mb-3">
          <span className="text-lg font-bold text-[#0B8AE6]">
            Br {Number(product.discount_price ?? product.selling_price).toLocaleString()}
          </span>
          {product.discount_price && (
            <span className="text-sm text-[#A9B9C7] line-through">
              Br {Number(product.selling_price).toLocaleString()}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between mb-3 text-[11px]">
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${isInStock ? "bg-[#ECFDF5] text-[#10B981]" : "bg-[#FEF2F2] text-[#EF4444]"} font-medium`}>
            {t(isInStock ? "In Stock" : "Out of Stock")}
          </span>
          {hasRating && (
            <div className="flex items-center gap-1 text-[#FBBF24]">
              <Star size={12} fill="#FBBF24" />
              <span className="text-[#A9B9C7]">{typeof rating === "number" ? rating.toFixed(1) : Number(rating || 0).toFixed(1)}</span>
            </div>
          )}
        </div>

        <div className="mt-auto pt-3">
          <button
            onClick={(event) => {
              event.stopPropagation();
              addToCart();
            }}
            disabled={!isInStock || isAdmin}
            className="w-full py-3 rounded-xl font-semibold text-[#0B8AE6] bg-[#EAF5FE] hover:bg-[#0B8AE6] hover:text-white hover:shadow-[0_0_20px_rgba(11,138,230,0.2)] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <ShoppingCart size={16} /> {t("Add to Cart")}
          </button>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
