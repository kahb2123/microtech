import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";
import { Menu, X, LogOut, BarChart3, Package, ShoppingCart, CreditCard, Users, Shield, ShieldCheck, Bell, TrendingUp, DollarSign, Building2, HardDrive, Mail, Monitor, Layout, Image, FileText, Eye, Settings, Plus, RotateCw } from "lucide-react";
import { formatCurrency } from "../utils/badge";
import { useLanguage } from "../context/LanguageContext";

const adminLinks = [
  { name: "Dashboard", href: "/admin", icon: <BarChart3 size={20} />, permission: "view_dashboard" },
  { name: "Staff", href: "/admin/users", icon: <Shield size={20} />, permission: "manage_users" },
  { name: "Roles & Permissions", href: "/admin/roles", icon: <ShieldCheck size={20} />, permission: "manage_users" },
  { name: "Products", href: "/admin/products", icon: <Package size={20} />, permission: "manage_products" },
  { name: "Categories", href: "/admin/categories", icon: <HardDrive size={20} />, permission: "manage_categories" },
  { name: "Inventory", href: "/admin/inventory", icon: <Building2 size={20} />, permission: "manage_inventory" },
  { name: "Orders", href: "/admin/orders", icon: <ShoppingCart size={20} />, permission: "manage_orders" },
  { name: "Sales", href: "/admin/sales", icon: <TrendingUp size={20} />, permission: "manage_sales" },
  { name: "Quick Sale / POS", href: "/admin/pos", icon: <CreditCard size={20} />, permission: "pos_sale", salesStaffOnly: true },
  { name: "My Sales History", href: "/admin/my-sales", icon: <FileText size={20} />, permission: "view_own_sales", salesStaffOnly: true },
  { name: "My Daily Sales", href: "/admin/my-daily-sales", icon: <TrendingUp size={20} />, permission: "view_own_sales", salesStaffOnly: true },
  { name: "My Sales Summary", href: "/admin/my-sales-summary", icon: <BarChart3 size={20} />, permission: "view_own_sales", salesStaffOnly: true },
  { name: "Purchases", href: "/admin/purchases", icon: <CreditCard size={20} />, permission: "manage_purchases" },
  { name: "Suppliers", href: "/admin/suppliers", icon: <Users size={20} />, permission: "manage_suppliers" },
  { name: "Customers", href: "/admin/customers", icon: <Users size={20} />, permission: "manage_customers" },
  { name: "Financial Management", href: "/admin/finance", icon: <DollarSign size={20} />, permission: "manage_finance" },
  { name: "Reports", href: "/admin/reports", icon: <Shield size={20} />, permission: "view_reports" },
  { name: "Contacts", href: "/admin/contacts", icon: <Mail size={20} />, permission: "manage_contacts" },
  { name: "Homepage Management", href: "/admin/homepage", icon: <Settings size={20} />, permission: "manage_homepage" },
];

const AdminLayout = ({ children }) => {
  const { user, logout, hasPermission } = useAuth();
  const { language, t, toggleLanguage } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isAdministrativeRole = ["Super Admin", "Administrator"].includes(user?.role_name);
  const visibleLinks = adminLinks.filter((link) => {
    if (link.salesStaffOnly) {
      return !isAdministrativeRole && hasPermission("manage_sales");
    }
    return hasPermission(link.permission);
  });

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate("/admin/login");
  };

  return (
    <div className="admin-site min-h-screen bg-light">
      {sidebarOpen && (
        <button
          type="button"
          aria-label={t("Close navigation menu")}
          className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside className={`fixed inset-y-0 left-0 z-30 w-[240px] bg-sidebar-bg border-r border-sidebar-bg transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between h-16 px-6 border-b border-white/10 bg-sidebar-bg">
            <Link to="/admin" className="flex items-center gap-2">
              <img src="/logo.jpg" alt="MicroTech Computers Logo" className="w-10 h-10 rounded-full object-cover" />
              <span className="font-bold text-on-dark">MicroTech</span>
            </Link>
            <button type="button" aria-label={t("Close navigation menu")} className="lg:hidden text-on-dark" onClick={() => setSidebarOpen(false)}>
              <X size={22} />
            </button>
          </div>
          <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
            {visibleLinks.map((link) => {
              if (link.group) {
                const activeChild = location.pathname.startsWith(link.href) || link.children.some((c) => location.pathname === c.href);
                return (
                  <div key={link.name} className="mb-1">
                    <button
                      type="button"
                      onClick={() => {
                        navigate(link.href);
                        setSidebarOpen(false);
                      }}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        activeChild ? "bg-primary text-white" : "text-white/90 hover:bg-white/10"
                      }`}
                    >
                      {link.icon}
                      <span>{t(link.name)}</span>
                    </button>
                    <div className="ml-8 space-y-0.5">
                      {link.children.map((child) => (
                        <Link
                          key={child.name}
                          to={child.href}
                          onClick={() => setSidebarOpen(false)}
                          className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                            location.pathname === child.href ? "bg-primary text-white" : "text-white/80 hover:bg-white/10 hover:text-white"
                          }`}
                        >
                          {child.icon}
                          {t(child.name)}
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              }
              return (
                <Link
                  key={link.name}
                  to={link.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    location.pathname === link.href || (link.href === "/admin/finance" && location.pathname.startsWith("/admin/finance/"))
                      ? "bg-primary text-white"
                      : "text-white/90 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {link.icon}
                  {t(link.name)}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-white/20 p-4">
            <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#F8FAFC] hover:bg-white/10 transition-colors">
              <LogOut size={20} />
              {t("Logout")}
            </button>
            <p className="text-xs text-white/80 text-center mt-2">            {user?.name || t("Admin User")}</p>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-col lg:ml-[240px]">
        <header className="header-bg sticky top-0 z-10 flex h-16 items-center justify-between border-b border-[#1A7893] px-3 sm:px-6">
          <button type="button" aria-label={t("Open navigation menu")} aria-expanded={sidebarOpen} className="text-slate-900 lg:hidden" onClick={() => setSidebarOpen((o) => !o)}>
            <Menu size={22} />
          </button>
          <div className="min-w-0">
            <div className="hidden sm:flex items-center text-sm">
            <span className="text-dark">{new Date().toLocaleDateString(language === "am" ? "am-ET" : "en-US", { weekday: "short", month: "short", day: "numeric" })}</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={t(language === "en" ? "Switch to Amharic" : "Switch to English")}
            className="rounded-md px-2 py-1 text-sm font-medium text-slate-900 transition-colors hover:bg-white/20"
          >
            {language === "en" ? "አማርኛ" : "English"}
          </button>
            <button className="relative p-2 text-slate-900 transition-colors lg:hidden">
              <Bell size={20} />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            <div className="flex items-center gap-3 px-2 py-1 rounded-lg hover:bg-white/20 transition-colors">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold text-slate-900">{user?.name || t("Admin User")}</p>
                <p className="text-xs text-slate-800 capitalize">{t(user?.role_id === 1 ? "Super Admin" : "Staff")}</p>
              </div>
              <div className="w-8 h-8 rounded-full bg-white border border-sky-200 flex items-center justify-center text-primary text-xs font-bold">
                {user?.name?.charAt(0) || "A"}
              </div>
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-3 pt-0 sm:px-4 lg:px-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
