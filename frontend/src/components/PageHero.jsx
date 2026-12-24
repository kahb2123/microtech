import { useEffect, useState } from "react";
import API from "../services/api";
import { getImageUrl } from "../utils/imageUrl";
import { useLanguage } from "../context/LanguageContext";

const PageHero = ({ title, subtitle, actions, children, className = "" }) => {
  const [bannerImages, setBannerImages] = useState({ desktop: "", mobile: "" });
  const { t } = useLanguage();

  useEffect(() => {
    let active = true;

    const loadLegacyBanner = () =>
      API.get("/homepage/public").then((response) => {
        const payload = response.data?.data?.data || response.data?.data || response.data || {};
        const settings = payload.settings || {};
        const hero = (payload.sections || []).find((section) => section.section_key === "hero");
        const heroBanner = hero?.items?.find((item) => item.item_type === "banner");
        const desktop =
          payload.banners?.[0]?.desktop_image_url ||
          heroBanner?.desktop_image_url ||
          heroBanner?.custom_image_url ||
          settings.hero_image_url?.setting_value ||
          payload.banners?.[0]?.mobile_image_url ||
          heroBanner?.mobile_image_url ||
          "";
        const mobile =
          payload.banners?.[0]?.mobile_image_url ||
          heroBanner?.mobile_image_url ||
          settings.hero_mobile_image_url?.setting_value ||
          desktop;
        return { desktop, mobile };
      });

    API.get("/homepage/public/hero-banner")
      .then((response) => {
        const banner = response.data?.data || {};
        return {
          desktop: banner.desktop_image_url || banner.mobile_image_url || "",
          mobile: banner.mobile_image_url || banner.desktop_image_url || "",
        };
      })
      .catch(() => null)
      .then((images) => (images?.desktop || images?.mobile ? images : loadLegacyBanner()))
      .then((images) => {
        if (active && images) {
          setBannerImages({
            desktop: getImageUrl(images.desktop || images.mobile),
            mobile: getImageUrl(images.mobile || images.desktop),
          });
        }
      })
      .catch((error) => {
        console.warn("Could not load the shared page banner", error);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className={`relative isolate overflow-hidden border-b border-[#19384B] ${className || "py-12 sm:py-16"}`}>
      {(bannerImages.desktop || bannerImages.mobile) && (
        <>
          <picture className="absolute inset-0 z-0 block">
            {bannerImages.mobile && <source media="(max-width: 639px)" srcSet={bannerImages.mobile} />}
            <img
              src={bannerImages.desktop || bannerImages.mobile}
              alt=""
              aria-hidden="true"
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          </picture>
          <div className="absolute inset-0 z-10 bg-gradient-to-r from-[#071521]/75 via-[#071521]/55 to-[#071521]/40" />
        </>
      )}
      {!bannerImages.desktop && !bannerImages.mobile && (
        <div className="absolute inset-0 z-0 bg-gradient-to-br from-[#071521] to-[#0B1D2B]" />
      )}
      <div className="relative z-20 mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        {children || (
          <div className="max-w-4xl">
            <h1 className="mb-2 text-3xl font-bold text-white drop-shadow-md sm:text-4xl">{t(title)}</h1>
            {subtitle && <p className="text-[#D2DEE8] drop-shadow-md">{t(subtitle)}</p>}
          </div>
        )}
        {actions}
      </div>
    </section>
  );
};

export default PageHero;
