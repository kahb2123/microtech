import { Link, useLocation } from "react-router-dom";
import { ArrowRight, Mail, ShieldCheck, Phone, RotateCw } from "lucide-react";
import ProductImage from "./ProductImage";
import { getImageUrl } from "../../utils/imageUrl";

const HeroSectionRenderer = ({ section, settings }) => {
  const items = section.items || [];
  const heroItem = items.find((i) => i.item_type === "hero") || items[0] || {};
  const heroImageItem = items.find((i) => i.item_type === "product") || null;
  const bannerItems = items.filter((i) => i.item_type === "banner").filter(Boolean);

  const badgeText = heroItem.custom_title || settings?.announcement_badge?.setting_value || "New Collection Arrived";
  const mainHeading = section.section_title || settings?.hero_main_heading?.setting_value || "Upgrade Your Tech";
  const highlightedText = heroItem.custom_description || settings?.hero_highlighted?.setting_value || "Experience";
  const subtitle = section.section_subtitle || settings?.hero_subtitle?.setting_value || "Discover premium computers, accessories, and technology at MicroTech Computers.";
  const primaryBtnText = heroItem.custom_button_text || settings?.hero_primary_button_text?.setting_value || "Explore Products";
  const primaryBtnUrl = heroItem.custom_url || settings?.hero_primary_button_url?.setting_value || "/products";
  const secondaryBtnText = settings?.hero_secondary_button_text?.setting_value || "Contact Us";
  const secondaryBtnUrl = settings?.hero_secondary_button_url?.setting_value || "/contact";
  const imagePosition = settings?.hero_image_position?.setting_value || "right";
  const imageSize = settings?.hero_image_size?.setting_value || "large";

  const heroImage = heroImageItem?.custom_image_url || heroImageItem?.product?.main_image || settings?.hero_image_url?.setting_value || null;
  const mobileImage = settings?.hero_mobile_image_url?.setting_value || null;

  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");

  const banner = bannerItems[0] || null;
  const bannerImage = banner?.desktop_image_url || banner?.mobile_image_url || null;
  const bannerButtonText = banner?.custom_button_text || banner?.button_text;
  const bannerButtonUrl = banner?.custom_url || banner?.button_url;
  const headingBase = highlightedText &&
    mainHeading.trim().toLowerCase().endsWith(highlightedText.trim().toLowerCase())
    ? mainHeading.trim().slice(0, -highlightedText.trim().length).trimEnd()
    : mainHeading;

  return (
    <section className="customer-hero relative isolate min-h-[700px] flex items-center justify-center overflow-hidden">
      {bannerImage ? (
        <>
          <picture className="absolute inset-0 z-0 block">
            {banner?.mobile_image_url && <source media="(max-width: 639px)" srcSet={getImageUrl(banner.mobile_image_url)} />}
            <img
              src={getImageUrl(bannerImage)}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover object-[70%_center]"
            />
          </picture>
          <div className="absolute inset-0 z-10 bg-gradient-to-r from-[#071521]/70 via-[#071521]/35 to-[#071521]/15" />
        </>
      ) : (
        <>
          <div className="absolute inset-0 z-0 bg-gradient-to-br from-[#071521] via-[#071521] to-[#071521]"></div>
          <div className="absolute top-[-10%] left-[-10%] z-0 w-[500px] h-[500px] bg-[#079FE8]/20 rounded-full blur-[120px] animate-pulse"></div>
          <div className="absolute bottom-[-10%] right-[-10%] z-0 w-[600px] h-[600px] bg-[#087DC5]/15 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: "2s" }}></div>
          <div className="absolute top-[20%] right-[10%] z-0 w-[400px] h-[400px] bg-[#32B9FF]/10 rounded-full blur-[100px]" style={{ animationDelay: "4s" }}></div>
        </>
      )}
      <div className="absolute top-0 left-0 z-20 w-full h-[1px] bg-gradient-to-r from-transparent via-[#079FE8] to-transparent"></div>

      <div className={`relative z-20 mx-auto w-full px-4 sm:px-6 lg:px-8 ${bannerImage ? "max-w-5xl" : "max-w-7xl"}`}>
        <div className={`flex min-h-[700px] items-center justify-between gap-12 ${bannerImage ? "flex-col justify-center" : `flex-col lg:flex-row ${imagePosition === "right" ? "lg:flex-row" : imagePosition === "left" ? "lg:flex-row-reverse" : "lg:flex-col"}`}`}>
          {!bannerImage && imagePosition !== "right" && heroImage && (
            <div className="flex-1 lg:w-1/2 flex items-center justify-center">
              <div className="relative">
                <ProductImage
                  src={heroImage}
                  alt="Featured product"
                  className={`w-full max-w-[500px] h-auto object-contain transition-transform duration-700 ease-out filter drop-shadow-[0_0_40px_rgba(7,159,232,0.3)] ${imageSize === "large" ? "max-w-[600px]" : imageSize === "medium" ? "max-w-[400px]" : "max-w-[300px]"}`}
                  fit="contain"
                />
              </div>
            </div>
          )}

          <div className={`w-full ${bannerImage ? "max-w-4xl text-center lg:text-left" : "flex-1 text-center lg:w-1/2 lg:text-left"}`}>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#079FE8]/10 border border-[#079FE8]/20 text-[#32B9FF] text-sm font-medium mb-8 backdrop-blur-sm">
              <span className="w-2 h-2 rounded-full bg-[#32B9FF] animate-pulse"></span>
              {banner?.banner_title || badgeText}
            </div>
            <h1 className={`text-4xl md:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight ${imagePosition === "center" ? "text-center" : ""}`}>
              {headingBase} <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#32B9FF] to-[#079FE8]">{highlightedText}</span>
            </h1>
            <p className={`text-[#A9B9C7] text-lg md:text-xl mb-10 max-w-lg lg:max-w-xl mx-auto lg:mx-none leading-relaxed font-light ${imagePosition === "center" ? "mx-auto text-center" : ""}`}>
              {subtitle}
            </p>
            <div className={`flex flex-col sm:flex-row gap-4 justify-center ${bannerImage || imagePosition === "center" ? "lg:justify-center" : "lg:justify-start"}`}>
              <Link to={bannerButtonUrl || primaryBtnUrl} className="px-10 py-4 text-lg font-semibold bg-[#079FE8] text-white rounded-xl flex items-center justify-center gap-2 whitespace-nowrap hover:bg-[#32B9FF] transition-all">
                {bannerButtonText || primaryBtnText} <ArrowRight size={20} />
              </Link>
              {!banner && <Link to={secondaryBtnUrl} className="px-10 py-4 text-lg font-semibold flex items-center justify-center gap-2 whitespace-nowrap border-2 border-[#A9B9C7] text-white hover:border-[#32B9FF] hover:bg-[#32B9FF]/10 transition-all">
                {secondaryBtnText} <Mail size={20} />
              </Link>}
            </div>

            <div className={`mt-12 flex flex-wrap items-center ${bannerImage || imagePosition === "center" ? "justify-center" : "justify-start"} gap-8 text-xs font-medium text-[#A9B9C7]`}>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-[#079FE8]/20 flex items-center justify-center text-[#32B9FF]"><Phone size={14} /></div>
                <span>Free Delivery in Addis Ababa</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-[#079FE8]/20 flex items-center justify-center text-[#32B9FF]"><ShieldCheck size={14} /></div>
                <span>2-Year Warranty</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-[#079FE8]/20 flex items-center justify-center text-[#32B9FF]"><RotateCw size={14} /></div>
                <span>Easy Returns</span>
              </div>
            </div>
          </div>

          {!bannerImage && imagePosition === "right" && heroImage && (
            <div className="flex-1 lg:w-1/2 flex items-center justify-center">
              <div className="relative">
                <ProductImage
                  src={heroImage}
                  alt="Featured product"
                  className={`w-full max-w-[500px] h-auto object-contain transition-transform duration-700 ease-out filter drop-shadow-[0_0_40px_rgba(7,159,232,0.3)] ${imageSize === "large" ? "max-w-[600px]" : imageSize === "medium" ? "max-w-[400px]" : "max-w-[300px]"}`}
                  fit="contain"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-0 left-0 z-20 h-32 w-full bg-gradient-to-t from-[#071521]/90 to-transparent"></div>
    </section>
  );
};

export default HeroSectionRenderer;
