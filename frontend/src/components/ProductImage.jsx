import { useEffect, useState } from "react";
import { getImageUrl } from "../utils/imageUrl";

const PLACEHOLDER_IMAGE = "/product-placeholder.svg";

const ProductImage = ({ src, alt = "", className = "", loading }) => {
  const [imageSrc, setImageSrc] = useState(getImageUrl(src) || PLACEHOLDER_IMAGE);

  useEffect(() => {
    setImageSrc(getImageUrl(src) || PLACEHOLDER_IMAGE);
  }, [src]);

  return (
    <img
      src={imageSrc}
      alt={alt}
      className={className}
      loading={loading}
      onError={() => setImageSrc(PLACEHOLDER_IMAGE)}
    />
  );
};

export default ProductImage;
