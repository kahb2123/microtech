import { useState, useEffect } from "react";
import API from "../../services/api";
import HomepageSectionRenderer from "../../components/home/HomepageSectionRenderer";
import HeroSection from "../../components/home/HeroSection";
import CategorySection from "../../components/home/CategorySection";
import FeaturedProducts from "../../components/home/FeaturedProducts";

const Home = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    const loadHomepage = async () => {
      try {
        const res = await API.get("/homepage/public");
        const payload = res.data?.data || res.data || {};
        setData(payload);
      } catch (err) {
        setError(err);
        console.warn("CMS homepage fetch failed, using static fallback", err);
      } finally {
        setLoading(false);
      }
    };

    loadHomepage();
  }, []);

  // Load live products/categories to enrich CMS sections that have no linked items
  useEffect(() => {
    if (!data) return;
    const loadFallback = async () => {
      try {
        const [pRes, cRes] = await Promise.all([
          API.get("/products/public?limit=12"),
          API.get("/categories"),
        ]);
        const pRaw = pRes.data?.data?.data || pRes.data?.data || pRes.data || [];
        const cRaw = cRes.data?.data?.data || cRes.data?.data || cRes.data || [];
        setProducts(Array.isArray(pRaw) ? pRaw : []);
        setCategories(Array.isArray(cRaw) ? cRaw : []);
      } catch (e) {
        console.warn("Failed to load fallback products/categories", e);
      }
    };
    loadFallback();
  }, [data]);

  // Enrich empty CMS sections with live data so the homepage is never blank
  const enrichSections = (sections) => {
    // Banner item references (with images) to inject into the hero section
    const bannerRefs = banners.length
      ? banners.map((b) => ({ item_type: "banner", ...b }))
      : [];

    const enrichedSections = sections.map((section) => {
      const key = section.section_key || "";
      if (
        key === "hero" &&
        bannerRefs.length &&
        !(section.items || []).some((item) => item.item_type === "banner")
      ) {
        return { ...section, items: [...bannerRefs, ...(section.items || [])] };
      }
      if (section.items && section.items.length > 0) return section;

      // Hero: if banners exist, attach them so hero renders full-width banner
      if (key === "hero" && bannerRefs.length) {
        return { ...section, items: bannerRefs };
      }

      if (key === "categories" || key === "category") {
        return { ...section, items: categories.map((c) => ({ item_type: "category", category: c })) };
      }
      if (["featured", "products", "product", "new_arrivals"].includes(key)) {
        return { ...section, items: products.map((p) => ({ item_type: "product", product: p })) };
      }
      return section;
    });

    if (
      bannerRefs.length &&
      !enrichedSections.some((section) => section.section_key === "hero")
    ) {
      return [{ id: "homepage-banner-hero", section_key: "hero", items: bannerRefs }, ...enrichedSections];
    }

    return enrichedSections;
  };

  const sections = data?.sections || [];
  const settings = data?.settings || {};
  const banners = data?.banners || [];
  const testimonials = data?.testimonials || [];
  const trustItems = data?.trust_items || [];

  // Fallback to static components if CMS data failed to load
  if (loading || error) {
    return (
      <>
        <HeroSection />
        <CategorySection />
        <FeaturedProducts />
      </>
    );
  }

  // If no CMS sections configured, fall back to static components
  if (!sections || sections.length === 0) {
    return (
      <>
        <HeroSection />
        <CategorySection />
        <FeaturedProducts />
      </>
    );
  }

  const enriched = enrichSections(sections);

  const heroUsedBanners = banners.length && enriched.some(
    (s) => (s.section_key || "") === "hero" && s.items && s.items.some((i) => i.item_type === "banner")
  );

  return (
    <main>
      {enriched.map((section) => (
        <HomepageSectionRenderer
          key={section.id}
          section={section}
          settings={settings}
        />
      ))}
      {!heroUsedBanners && banners.length > 0 && (
        <HomepageSectionRenderer
          key="banners"
          section={{ section_key: "banners", items: banners.map((b) => ({ item_type: "banner", ...b })) }}
          settings={settings}
        />
      )}
      {testimonials.length > 0 && (
        <HomepageSectionRenderer
          key="testimonials"
          section={{ section_key: "testimonials", items: testimonials.map((t) => ({ item_type: "testimonial", ...t })) }}
          settings={settings}
        />
      )}
      {trustItems.length > 0 && (
        <HomepageSectionRenderer
          key="trust_items"
          section={{ section_key: "trust_items", items: trustItems.map((t) => ({ item_type: "trust", ...t })) }}
          settings={settings}
        />
      )}
    </main>
  );
};

export default Home;
