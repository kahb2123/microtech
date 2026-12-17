import { Link, useLocation } from "react-router-dom";
import { Menu, X, ShoppingCart, Search } from "lucide-react";
import { useCart } from "../hooks/useCart";

const Navbar = () => {
  const location = useLocation();
  const { itemCount } = useCart();
  const isAdmin = location.pathname.startsWith("/admin");

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <img src="/logo.jpg" alt="MicroTech Computers Logo" className="w-10 h-10 rounded-full object-cover" />
            <span className="font-bold text-xl tracking-tight text-dark">MicroTech</span>
            <span className="text-xs font-medium text-primary ml-1">Computers</span>
          </div>

          <nav className="hidden md:flex items-center gap-8">
            {["Home", "Products", "Services", "About Us", "Contact"].map((item) => (
              <Link
                key={item}
                to={item === "Home" ? "/" : `/${item.toLowerCase().replace(" ", "-")}`}
                className={`text-sm font-medium text-gray-600 hover:text-primary transition-colors whitespace-nowrap ${
                  location.pathname === (item === "Home" ? "/" : `/${item.toLowerCase().replace(" ", "-")}`)
                    ? "text-primary"
                    : ""
                }`}
              >
                {item}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <button className="text-gray-400 hover:text-primary relative">
              <Search size={18} />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full hidden md:block"></span>
            </button>
            <Link to="/cart" className="relative group">
              <ShoppingCart size={20} className="text-gray-600 group-hover:text-primary" />
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-primary text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">{itemCount}</span>
              )}
            </Link>
          </div>

          <button className="md:hidden text-gray-600" id="mobile-menu-btn">
            <Menu size={22} />
          </button>
        </div>
      </div>

      <div id="mobile-menu" className="md:hidden bg-white border-b border-gray-100 overflow-hidden transition-all max-h-0 duration-300">
        <div className="px-4 py-3 space-y-3">
          {["Home", "Products", "Services", "About Us", "Contact"].map((item) => (
            <Link key={item} to={item === "Home" ? "/" : `/${item.toLowerCase().replace(" ", "-")}`} className="block px-4 py-2 text-gray-700 hover:bg-light hover:text-primary rounded-lg whitespace-nowrap">
              {item}
            </Link>
          ))}
          <div className="pt-4">
            <Link to="/cart" className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-light rounded-lg">
              <ShoppingCart size={18} /> Cart ({itemCount})
            </Link>
          </div>
          {!isAdmin && (
            <a href="/admin" className="block px-4 py-2 text-primary font-medium hover:bg-light rounded-lg">Admin Dashboard</a>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
