import { Link } from "react-router-dom";

const BannerSectionRenderer = ({ section, settings }) => {
  const items = section.items || [];
  const banners = items.length ? items : [];

  if (banners.length === 0) return null;

  return (
    <section className="py-20 bg-[#071521]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {banners.map((banner, i) => {
            const bgColor = i % 2 === 0 ? "bg-[#0B1D2B]" : "bg-[#0A1B29]";
            return (
              <Link
                key={banner.id || i}
                to={banner.custom_url || "/products"}
                className={`group relative overflow-hidden rounded-3xl border border-[#19384B] ${bgColor} p-6 hover:border-[#079FE8]/50 hover:shadow-[0_0_40px_rgba(7,159,232,0.1)] transition-all duration-300 flex flex-col h-full`}
              >
                <div className="absolute top-0 right-0 p-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#32B9FF] bg-[#079FE8]/10 px-3 py-1 rounded-full border border-[#079FE8]/20">
                    Shop Now
                  </span>
                </div>
                <div className="relative z-10 flex-1 mb-6">
                  <h3 className="text-2xl font-bold text-white mb-2 line-clamp-2">{banner.custom_title || banner.banner_title || "Special Offer"}</h3>
                  <p className="text-[#A9B9C7] text-sm line-clamp-3">{banner.custom_description || banner.banner_subtitle || "Discover amazing deals on premium tech products."}</p>
                </div>
                <div className="mt-auto inline-flex items-center gap-2 text-[#32B9FF] font-semibold text-sm">
                  {banner.custom_button_text || "Shop Now"} <span className="text-xs">→</span>
                </div>
                <div className="absolute inset-0 bg-gradient-to-tr from-[#079FE8]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default BannerSectionRenderer;
