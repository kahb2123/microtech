import { useEffect, useState } from "react";
import { ShoppingCart } from "lucide-react";
import ProductImage from "./ProductImage";
import { getImageUrl } from "../utils/imageUrl";

const stopMediaPropagation = (event) => event.stopPropagation();

const ProductMedia = ({ product, children }) => {
  const imageUrl = product.imageUrl || product.images?.[0]?.image_url || "";
  const modelUrl = product.modelUrl ? getImageUrl(product.modelUrl) : "";
  const posterUrl = getImageUrl(imageUrl);
  const [viewerLoaded, setViewerLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    setViewerLoaded(false);

    if (!modelUrl) return () => {
      active = false;
    };

    import("@google/model-viewer")
      .then(() => {
        if (active) setViewerLoaded(true);
      })
      .catch((error) => {
        console.error("Failed to load the 3D model viewer", error);
      });

    return () => {
      active = false;
    };
  }, [modelUrl]);

  return (
    <div className="relative z-10 aspect-[4/3] overflow-hidden rounded-[10px] bg-[#F1F5F9] border border-[#E2E8F0] mb-4 group-hover:border-[#0B8AE6]/30 transition-all duration-300">
      {modelUrl && viewerLoaded ? (
        <>
          <model-viewer
            src={modelUrl}
            poster={posterUrl || undefined}
            alt={product.name}
            camera-controls
            auto-rotate
            rotation-per-second="20deg"
            shadow-intensity="1"
            style={{ width: "100%", height: "100%", backgroundColor: "transparent" }}
            onPointerDown={stopMediaPropagation}
            onPointerMove={stopMediaPropagation}
            onPointerUp={stopMediaPropagation}
            onPointerCancel={stopMediaPropagation}
            onClick={stopMediaPropagation}
            onWheel={stopMediaPropagation}
            onTouchStart={stopMediaPropagation}
            onTouchMove={stopMediaPropagation}
            onTouchEnd={stopMediaPropagation}
          />
          <span className="model-viewer-badge pointer-events-none absolute bottom-2 right-2 rounded-full bg-[rgba(30,41,59,0.75)] px-2.5 py-1 text-xs text-white">
            3D &bull; Drag to Rotate
          </span>
        </>
      ) : imageUrl ? (
        <ProductImage
          src={imageUrl}
          alt={product.name}
          className="w-full h-full object-contain transition-transform duration-700 ease-out group-hover:scale-105"
          fit="contain"
        />
      ) : (
        <div className="w-full h-full bg-[#F1F5F9] flex items-center justify-center">
          <div className="w-16 h-16 rounded-full bg-[#EAF5FE] flex items-center justify-center text-[#0B8AE6] animate-pulse">
            <ShoppingCart size={32} />
          </div>
        </div>
      )}
      {children}
    </div>
  );
};

export default ProductMedia;
