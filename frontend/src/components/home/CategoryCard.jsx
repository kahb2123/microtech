import { Link, useLocation } from "react-router-dom";
import ProductImage from "./ProductImage";

const CATEGORY_IMAGE_MAP = {
  "Laptops": "/uploads/laptop-dell-xps-1.jpg",
  "Desktop Computers": "/uploads/desktop-asus-proart-1.jpg",
  "Monitors": "/uploads/monitor-lg-ultrawide-1.jpg",
  "Keyboards & Mice": "/uploads/keyboard-logitech-mx-1.jpg",
  "Headphones & Audio": "/uploads/mouse-logitech-mx-1.jpg",
  "Storage Devices": "/uploads/ssd-samsung-980-1.jpg",
  "Networking Devices": "/uploads/hub-anker-7in1-1.jpg",
  "Computer Accessories": "/uploads/backpack-targus-1.jpg",
};

const CategoryCard = ({ category, fallbackImage }) => {
  const location = useLocation();
  const imageUrl = category.image_url || CATEGORY_IMAGE_MAP[category.name] || fallbackImage;
  const isActive = location.pathname === `/products?category=${category.id}` ||
    location.pathname === `/products?category=${category.slug}`;

  return (
    <Link
      to={`/products?category=${category.id}`}
      className="group relative flex w-44 flex-none snap-start flex-col items-center justify-center cursor-pointer sm:w-48 lg:w-52"
    >
      {/* Glowing circular platform */}
      <div className="relative z-10 w-40 h-40 rounded-full flex items-center justify-center">
        <div className="absolute inset-0 rounded-full bg-[#079FE8]/20 blur-3xl transition-all duration-300 group-hover:bg-[#079FE8]/40"></div>
        <div className="absolute inset-0 rounded-full border border-[#079FE8]/30 group-hover:border-[#32B9FF]/50 transition-all duration-300"></div>
        <div className="relative z-20 w-32 h-32 rounded-full bg-[#102536] flex items-center justify-center overflow-hidden border border-[#079FE8]/20 shadow-[0_0_30px_rgba(7,159,232,0.2)] transition-all duration-300 group-hover:shadow-[0_0_50px_rgba(7,159,232,0.4)] group-hover:scale-105">
          <ProductImage
            src={imageUrl}
            alt={category.name}
            className="w-24 h-24 object-contain transition-transform duration-500 group-hover:scale-110"
            fit="contain"
          />
        </div>
      </div>

      {/* Category name */}
      <div className="mt-4 flex flex-col items-center text-center">
        <span className="text-base font-semibold text-white group-hover:text-[#32B9FF] transition-colors">
          {category.name}
        </span>
        {isActive && (
          <span className="mt-0.5 w-12 h-0.5 bg-[#32B9FF] rounded-full"></span>
        )}
      </div>
    </Link>
  );
};

export default CategoryCard;
