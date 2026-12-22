import { useEffect, useState } from "react";
import { getImageUrl } from "../../utils/imageUrl";

const PLACEHOLDER_IMAGE = "/product-placeholder.svg";

const ProductImage = ({ src, alt = "", className = "", fit = "contain", fallback = true }) => {
  const [imageSrc, setImageSrc] = useState(getImageUrl(src) || PLACEHOLDER_IMAGE);
  const [error, setError] = useState(false);

  useEffect(() => {
    setImageSrc(getImageUrl(src) || PLACEHOLDER_IMAGE);
    setError(false);
  }, [src]);

  return (
    <img
      src={imageSrc}
      alt={alt}
      className={className}
      style={{ objectFit: fit }}
      onError={() => {
        if (fallback && !error) {
          setImageSrc(PLACEHOLDER_IMAGE);
          setError(true);
        }
      }}
      loading="lazy"
    />
  );
};

export default ProductImage;
