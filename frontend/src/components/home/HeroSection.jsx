import { useState, useEffect } from "react";
import API from "../../services/api";
import HeroSectionRenderer from "./HeroSectionRenderer";

const HeroSection = () => {
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    let active = true;
    API.get("/homepage/public/hero-banner")
      .then((response) => {
        const image = response.data?.data || {};
        if (active && (image.desktop_image_url || image.mobile_image_url)) {
          setBanner({ item_type: "banner", ...image });
        }
      })
      .catch((error) => {
        if (active) console.warn("Could not load the homepage hero banner", error);
      });

    return () => {
      active = false;
    };
  }, []);

  return <HeroSectionRenderer section={{ section_key: "hero", items: banner ? [banner] : [] }} settings={{}} />;
};

export default HeroSection;
