import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, X, ShoppingCart, Search, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { useCart } from "../hooks/useCart";

const Navbar = () => {
  const location = useLocation();
  const { itemCount } = useCart();
  const isAdmin = location.pathname.startsWith("/admin");
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-[#071521]/90 backdrop-blur-md border-b border-[#079FE8]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <img src="/logo.jpg" alt="MicroTech Computers Logo" className="w-10 h-10 rounded-full object-cover" />
            <span className="font-bold text-xl tracking-tight text-white">MicroTech</span>
            <span className="text-xs font-medium text-highlight ml-1">Computers</span>
          </div>

          <nav className="hidden md:flex items-center gap-8">
            {["Home", "Products", "Services", "About Us", "Contact"].map((item) => (
              <Link
                key={item}
                to={item === "Home" ? "/" : `/${item.toLowerCase().replace(" ", "-")}`}
                className={`text-sm font-medium text-[#A9B9C7] hover:text-white transition-colors whitespace-nowrap ${
                  location.pathname === (item === "Home" ? "/" : `/${item.toLowerCase().replace(" ", "-")}`)
                    ? "text-[#32B9FF]"
                    : ""
                }`}
              >
                {item}
              </Link>
            ))}
          </nav>

          <Link
            to="/staff/login"
            className="hidden md:flex items-center gap-1.5 text-sm font-medium text-[#32B9FF] hover:text-[#079FE8] transition-colors whitespace-nowrap"
          >
            <UserRound size={16} /> Staff
          </Link>

          <div className="flex items-center gap-4">
            <button className="text-[#A9B9C7] hover:text-white relative" onClick={() => navigate("/products?search=")}>
              <Search size={18} />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-[#32B9FF] rounded-full hidden md:block"></span>
            </button>
            <Link to="/cart" className="relative group">
              <ShoppingCart size={20} className="text-[#A9B9C7] group-hover:text-white" />
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#079FE8] text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">{itemCount}</span>
              )}
            </Link>
          </div>

          <button
            type="button"
            className="md:hidden text-[#A9B9C7]"
            id="mobile-menu-btn"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      <div
        id="mobile-menu"
        className={`md:hidden bg-[#071521] border-b border-[#079FE8]/20 overflow-hidden transition-all duration-300 ease-in-out ${
          mobileOpen ? "max-h-[400px]" : "max-h-0"
        }`}
      >
        <div className="px-4 py-3 space-y-3">
          {["Home", "Products", "Services", "About Us", "Contact"].map((item) => (
            <Link key={item} onClick={() => setMobileOpen(false)} to={item === "Home" ? "/" : `/${item.toLowerCase().replace(" ", "-")}`} className="block px-4 py-2 text-[#A9B9C7] hover:bg-[#102536] hover:text-white rounded-lg whitespace-nowrap">
              {item}
            </Link>
          ))}
          <div className="pt-4">
            <Link to="/staff/login" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 px-4 py-2 text-[#32B9FF] font-medium hover:bg-[#102536] rounded-lg">
              <UserRound size={18} /> Staff Sign In
            </Link>
            <Link to="/cart" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 px-4 py-2 text-[#A9B9C7] hover:bg-[#102536] hover:text-white rounded-lg">
              <ShoppingCart size={18} /> Cart ({itemCount})
            </Link>
          </div>
          {!isAdmin && (
            <a href="/admin" onClick={() => setMobileOpen(false)} className="block px-4 py-2 text-[#32B9FF] font-medium hover:bg-[#102536] rounded-lg">Admin Dashboard</a>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
