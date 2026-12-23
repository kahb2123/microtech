import { useState, useEffect, useRef, useCallback } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ProductCard from "./ProductCard";
import { useLanguage } from "../../context/LanguageContext";

const ProductCarousel = ({ products, title = "Featured Tech" }) => {
  const { t } = useLanguage();
  const containerRef = useRef(null);
  const [isScrolling, setIsScrolling] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    setCanScrollLeft(container.scrollLeft > 10);
    setCanScrollRight(container.scrollLeft < container.scrollWidth - container.clientWidth - 10);
  }, []);

  const scrollLeft = () => {
    const container = containerRef.current;
    if (container) {
      container.scrollBy({ left: -320, behavior: "smooth" });
      setIsScrolling(true);
      setTimeout(() => setIsScrolling(false), 300);
    }
  };

  const scrollRight = () => {
    const container = containerRef.current;
    if (container) {
      container.scrollBy({ left: 320, behavior: "smooth" });
      setIsScrolling(true);
      setTimeout(() => setIsScrolling(false), 300);
    }
  };

  const handleWheel = (e) => {
    if (e.deltaY === 0) return;
    e.preventDefault();
    const container = containerRef.current;
    if (container) container.scrollLeft += e.deltaY;
  };

  useEffect(() => {
    updateScrollState();
    const container = containerRef.current;
    container?.addEventListener("scroll", updateScrollState, { passive: true });
    return () => container?.removeEventListener("scroll", updateScrollState);
  }, [products, updateScrollState]);

  const visibleCount = Math.min(Math.floor(window.innerWidth / 260), 4);

  return (
    <section className="py-20 bg-[#071521]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h2 className="text-3xl font-bold text-white mb-1">{t(title)}</h2>
            <p className="text-[#A9B9C7] text-sm">{t("Premium computers and accessories")}</p>
          </div>
          <button
            onClick={() => {
              const container = containerRef.current;
              if (container) container.scrollBy({ left: container.clientWidth, behavior: "smooth" });
            }}
            className="text-sm font-medium text-[#32B9FF] hover:text-[#079FE8] transition-colors flex items-center gap-1 px-4 py-2 rounded-lg border border-[#079FE8]/20 hover:bg-[#079FE8]/10"
          >
            {t("View All Products")} <ChevronRight size={16} />
          </button>
        </div>

        <div
          ref={containerRef}
          className="flex gap-6 overflow-x-auto snap-x snap-mandatory scrollbar-hide pb-6"
          onWheel={handleWheel}
          onMouseEnter={() => setIsScrolling(true)}
          onMouseLeave={() => setIsScrolling(false)}
        >
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              className="flex-shrink-0 w-[260px] snap-start"
            />
          ))}
          <div className="w-24 flex-shrink-0" />
        </div>

        {/* Navigation arrows */}
        <div className="absolute inset-y-0 left-0 right-0 flex items-center justify-between px-4 pointer-events-none md:px-8 lg:px-0">
          <button
            onClick={scrollLeft}
            disabled={!canScrollLeft}
            className={`pointer-events-auto absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-[#102536] border border-[#079FE8]/40 flex items-center justify-center text-[#32B9FF] hover:bg-[#079FE8] hover:text-white transition-all z-10 shadow-lg ${!canScrollLeft ? "opacity-0" : "opacity-100"}`}
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={scrollRight}
            disabled={!canScrollRight}
            className={`pointer-events-auto absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-[#102536] border border-[#079FE8]/40 flex items-center justify-center text-[#32B9FF] hover:bg-[#079FE8] hover:text-white transition-all z-10 shadow-lg ${!canScrollRight ? "opacity-0" : "opacity-100"}`}
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </section>
  );
};

export default ProductCarousel;
