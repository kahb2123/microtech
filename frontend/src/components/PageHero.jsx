import { useEffect, useState } from "react";
import API from "../services/api";
import { getImageUrl } from "../utils/imageUrl";
import { useLanguage } from "../context/LanguageContext";

const PageHero = ({ title, subtitle, actions, children, className = "" }) => {
  const [bannerUrl, setBannerUrl] = useState("");
  const { t } = useLanguage();

  useEffect(() => {
    let active = true;
    const loadLegacyBanner = () => API.get("/homepage/public").then((response) => {
      const payload = response.data?.data?.data || response.data?.data || response.data || {};
      const settings = payload.settings || {};
      const hero = (payload.sections || []).find((section) => section.section_key === "hero");
      const heroBanner = hero?.items?.find((item) => item.item_type === "banner");
      return (
        heroBanner?.custom_image_url ||
        heroBanner?.desktop_image_url ||
        heroBanner?.mobile_image_url ||
        settings.hero_image_url?.setting_value ||
        payload.banners?.[0]?.desktop_image_url ||
        payload.banners?.[0]?.mobile_image_url ||
        ""
      );
    });

    API.get("/homepage/public/hero-banner")
      .then((response) => {
        const banner = response.data?.data || {};
        return banner.desktop_image_url || banner.mobile_image_url || "";
      })
      .catch(() => "")
      .then((image) => image || loadLegacyBanner())
      .then((image) => {
        if (active && image) setBannerUrl(getImageUrl(image));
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
      {bannerUrl && (
        <>
          <img
            src={bannerUrl}
            alt=""
            aria-hidden="true"
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 z-0 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 z-10 bg-gradient-to-r from-[#071521]/75 via-[#071521]/55 to-[#071521]/40" />
        </>
      )}
      {!bannerUrl && <div className="absolute inset-0 z-0 bg-gradient-to-br from-[#071521] to-[#0B1D2B]" />}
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
