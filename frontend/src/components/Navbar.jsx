import { Link, useLocation } from "react-router-dom";
import { Menu, X, ShoppingCart, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { useCart } from "../hooks/useCart";
import { useLanguage } from "../context/LanguageContext";

const Navbar = () => {
  const location = useLocation();
  const { itemCount } = useCart();
  const { language, t, toggleLanguage } = useLanguage();
  const isAdmin = location.pathname.startsWith("/admin");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <nav className="header-bg fixed top-0 left-0 right-0 z-50 backdrop-blur-md border-b border-[#1A7893] shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <img src="/logo.jpg" alt="MicroTech Computers Logo" className="w-10 h-10 rounded-full object-cover" />
            <span className="font-bold text-xl tracking-tight text-slate-900">MicroTech</span>
            <span className="hidden sm:inline text-xs font-medium text-slate-900 ml-1">Computers</span>
          </div>

          <nav className="hidden md:flex items-center gap-8">
            {["Home", "Products", "Services", "About Us", "Contact"].map((item) => (
              <Link
                key={item}
                to={item === "Home" ? "/" : `/${item.toLowerCase().replace(" ", "-")}`}
                className={`text-sm font-medium text-slate-900 hover:text-slate-700 transition-colors whitespace-nowrap ${
                  location.pathname === (item === "Home" ? "/" : `/${item.toLowerCase().replace(" ", "-")}`)
                    ? "underline underline-offset-8"
                    : ""
                }`}
              >
                {t(item)}
              </Link>
            ))}
          </nav>

          <Link
            to="/staff/login"
            className="hidden md:flex items-center gap-1.5 text-sm font-medium text-slate-900 hover:text-slate-700 transition-colors whitespace-nowrap"
          >
            <UserRound size={16} /> {t("Staff")}
          </Link>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label={t(language === "en" ? "Switch to Amharic" : "Switch to English")}
              className="rounded-md px-2 py-1 text-sm font-medium text-slate-900 transition-colors hover:bg-white/20"
            >
              {language === "en" ? "አማርኛ" : "English"}
            </button>
            <Link to="/cart" aria-label={t("Cart")} className="relative group">
              <ShoppingCart size={20} className="text-slate-900 group-hover:text-slate-700" />
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#079FE8] text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">{itemCount}</span>
              )}
            </Link>
          </div>

          <button
            type="button"
            className="md:hidden text-slate-900"
            id="mobile-menu-btn"
            aria-label={t(mobileOpen ? "Close menu" : "Open menu")}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      <div
        id="mobile-menu"
        className={`header-bg md:hidden border-b border-[#1A7893] overflow-hidden transition-all duration-300 ease-in-out ${
          mobileOpen ? "max-h-[400px]" : "max-h-0"
        }`}
      >
        <div className="px-4 py-3 space-y-3">
          {["Home", "Products", "Services", "About Us", "Contact"].map((item) => (
            <Link key={item} onClick={() => setMobileOpen(false)} to={item === "Home" ? "/" : `/${item.toLowerCase().replace(" ", "-")}`} className="block px-4 py-2 text-slate-900 hover:bg-white/20 rounded-lg whitespace-nowrap">
              {t(item)}
            </Link>
          ))}
          <div className="pt-4">
            <Link to="/staff/login" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 px-4 py-2 text-slate-900 font-medium hover:bg-white/20 rounded-lg">
              <UserRound size={18} /> {t("Staff Sign In")}
            </Link>
            <Link to="/cart" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 px-4 py-2 text-slate-900 hover:bg-white/20 rounded-lg">
              <ShoppingCart size={18} /> {t("Cart")} ({itemCount})
            </Link>
          </div>
          {!isAdmin && (
            <a href="/admin" onClick={() => setMobileOpen(false)} className="block px-4 py-2 text-slate-900 font-medium hover:bg-white/20 rounded-lg">{t("Admin Dashboard")}</a>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
