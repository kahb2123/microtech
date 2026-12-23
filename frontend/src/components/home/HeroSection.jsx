import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { ArrowRight, Mail, Phone } from "lucide-react";
import API from "../../services/api";
import ProductImage from "./ProductImage";

const HeroSection = () => {
  const [heroImage, setHeroImage] = useState(null);

  useEffect(() => {
    API.get("/products/public?limit=1")
      .then((r) => {
        const products = r.data.data?.data || r.data.data || [];
        if (products.length && products[0].images?.[0]) {
          setHeroImage(products[0].images[0].image_url);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <section className="customer-hero relative overflow-hidden min-h-[700px] flex items-center justify-center">
      {/* Dark blue gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#071521] via-[#071521] to-[#071521]"></div>

      {/* Subtle blue glow orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-[#079FE8]/20 rounded-full blur-[120px] animate-pulse"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-[#087DC5]/15 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: "2s" }}></div>
      <div className="absolute top-[20%] right-[10%] w-[400px] h-[400px] bg-[#32B9FF]/10 rounded-full blur-[100px]" style={{ animationDelay: "4s" }}></div>

      {/* Diagonal accent line */}
      <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#079FE8] to-transparent"></div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-12 h-full min-h-[700px]">

          {/* Left: Content */}
          <div className="flex-1 lg:w-1/2 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#079FE8]/10 border border-[#079FE8]/20 text-[#32B9FF] text-sm font-medium mb-8 backdrop-blur-sm">
              <span className="w-2 h-2 rounded-full bg-[#32B9FF] animate-pulse"></span>
              New Collection Arrived
            </div>
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight">
              Upgrade Your Tech <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#32B9FF] to-[#079FE8]">Experience</span>
            </h1>
            <p className="text-[#A9B9C7] text-lg md:text-xl mb-10 max-w-lg lg:max-w-xl mx-auto lg:mx-none leading-relaxed font-light">
              Discover premium computers, accessories, and technology at MicroTech Computers.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Link to="/products" className="btn-primary px-10 py-4 text-lg font-semibold flex items-center justify-center gap-2 whitespace-nowrap">
                Explore Products <ArrowRight size={20} />
              </Link>
              <Link to="/contact" className="px-10 py-4 text-lg font-semibold flex items-center justify-center gap-2 whitespace-nowrap border-2 border-[#A9B9C7] text-white hover:border-[#32B9FF] hover:bg-[#32B9FF]/10 transition-all">
                Contact Us <Mail size={20} />
              </Link>
            </div>

            {/* Trust indicators */}
            <div className="mt-12 flex items-center justify-center lg:justify-start gap-8 text-xs font-medium text-[#A9B9C7]">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-[#079FE8]/20 flex items-center justify-center text-[#32B9FF]">
                  <Phone size={14} />
                </div>
                <span>Free Delivery in Addis Ababa</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-[#079FE8]/20 flex items-center justify-center text-[#32B9FF]">
                  <ShieldCheckIcon size={14} />
                </div>
                <span>2-Year Warranty</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-[#079FE8]/20 flex items-center justify-center text-[#32B9FF]">
                  <RefreshIcon size={14} />
                </div>
                <span>Easy Returns</span>
              </div>
            </div>
          </div>

          {/* Right: Product Image */}
          <div className="flex-1 lg:w-1/2 flex items-center justify-center relative group">
            {heroImage ? (
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-t from-[#071521] via-transparent to-transparent pointer-events-none"></div>
                <ProductImage
                  src={heroImage}
                  alt="Featured laptop"
                  className="w-full max-w-[500px] h-auto object-contain transition-transform duration-700 ease-out group-hover:scale-105 filter drop-shadow-[0_0_40px_rgba(7,159,232,0.3)]"
                  fit="contain"
                />
              </div>
            ) : (
              <div className="w-[500px] h-[500px] bg-[#102536] rounded-3xl border border-[#079FE8]/30 flex items-center justify-center relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-tr from-[#079FE8]/10 to-[#087DC5]/10 animate-pulse"></div>
                <div className="relative z-10 flex flex-col items-center gap-3">
                  <div className="w-24 h-24 rounded-full bg-[#079FE8]/20 flex items-center justify-center text-[#32B9FF] mb-4 animate-pulse">
                    <LaptopIcon size={48} />
                  </div>
                  <span className="text-[#A9B9C7] text-sm font-medium">Featured Product</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-[#071521] to-transparent pointer-events-none"></div>
    </section>
  );
};

// Inline icons to avoid extra imports
const ShieldCheckIcon = ({ size = 20, className = "" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M12 2l3.09 6.26C20.06 8.74 18.67 11 16 11h-4a4 4 0 0 0-1-0.48l-4.88-3.69A2 2 0 0 0 5 8l-2 4a2 2 0 0 0 2.12 2.52l2.62 1.47c.7.39 1.5.57 2.12.57h4.76c2.15 0 4.06-2.26 2.34-4.74z" />
  </svg>
);

const RefreshIcon = ({ size = 20, className = "" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M1 4v6h6M23 4v-6h-6M1 20v-6h6M23 20v6h-6" />
  </svg>
);

const LaptopIcon = ({ size = 48, className = "" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <rect width="18" height="12" x="3" y="4" rx="2" ry="2" />
    <line x1="3" x2="21" y1="16" y2="16" />
  </svg>
);

export default HeroSection;
