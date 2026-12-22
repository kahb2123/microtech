import { Link } from "react-router-dom";
import HeroSectionRenderer from "./HeroSectionRenderer";
import BannerSectionRenderer from "./BannerSectionRenderer";
import CategorySectionRenderer from "./CategorySectionRenderer";
import ProductSectionRenderer from "./ProductSectionRenderer";
import TestimonialSectionRenderer from "./TestimonialSectionRenderer";
import TrustSectionRenderer from "./TrustSectionRenderer";

const HomepageSectionRenderer = ({ section, settings }) => {
  const key = section.section_key || "";

  switch (key) {
    case "hero":
      return <HeroSectionRenderer section={section} settings={settings} />;
    case "banners":
    case "banner":
      return <BannerSectionRenderer section={section} settings={settings} />;
    case "categories":
    case "category":
      return <CategorySectionRenderer section={section} settings={settings} />;
    case "featured":
    case "products":
    case "product":
      return <ProductSectionRenderer section={section} settings={settings} />;
    case "testimonials":
    case "testimonial":
      return <TestimonialSectionRenderer section={section} settings={settings} />;
    case "trust":
    case "trust_items":
      return <TrustSectionRenderer section={section} settings={settings} />;
    default:
      return null;
  }
};

export default HomepageSectionRenderer;
