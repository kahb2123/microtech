import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";
import { Menu, X, LogOut, BarChart3, Package, ShoppingCart, CreditCard, Users, Shield, ShieldCheck, Bell, TrendingUp, DollarSign, Building2, HardDrive, Mail, Monitor, Layout, Image, FileText, Eye, Settings, Plus, RotateCw, Camera, KeyRound, ChevronDown } from "lucide-react";
import { formatCurrency } from "../utils/badge";
import { useLanguage } from "../context/LanguageContext";
import { getImageUrl } from "../utils/imageUrl";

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
  { name: "My Sales Report", href: "/admin/my-sales", icon: <FileText size={20} />, permission: "view_own_sales", salesStaffOnly: true },
  { name: "Purchases", href: "/admin/purchases", icon: <CreditCard size={20} />, permission: "manage_purchases" },
  { name: "Suppliers", href: "/admin/suppliers", icon: <Users size={20} />, permission: "manage_suppliers" },
  { name: "Customers", href: "/admin/customers", icon: <Users size={20} />, permission: "manage_customers" },
  { name: "Financial Management", href: "/admin/finance", icon: <DollarSign size={20} />, permission: "manage_finance" },
  { name: "Reports", href: "/admin/reports", icon: <Shield size={20} />, permission: "view_reports" },
  { name: "Contacts", href: "/admin/contacts", icon: <Mail size={20} />, permission: "manage_contacts" },
  { name: "Homepage Management", href: "/admin/homepage", icon: <Settings size={20} />, permission: "manage_homepage" },
];

const AdminLayout = ({ children }) => {
  const { user, logout, hasPermission, updateUser } = useAuth();
  const { language, t, toggleLanguage } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ current_password: "", new_password: "", confirm_password: "" });
  const [passwordError, setPasswordError] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const profileRef = useRef(null);
  const avatarInputRef = useRef(null);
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

  useEffect(() => {
    const closeProfileMenu = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) setProfileMenuOpen(false);
    };
    document.addEventListener("pointerdown", closeProfileMenu);
    return () => document.removeEventListener("pointerdown", closeProfileMenu);
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/admin/login");
  };

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setProfileMessage(t("Please choose an image file."));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileMessage(t("Profile photo must be 5 MB or smaller."));
      return;
    }

    setAvatarSaving(true);
    setProfileMessage("");
    const formData = new FormData();
    formData.append("avatar", file);
    try {
      const response = await API.put("/auth/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      updateUser({ avatar_url: response.data.data?.avatar_url });
      setProfileMessage(t("Profile photo updated."));
    } catch (error) {
      setProfileMessage(error.response?.data?.message || t("Could not update profile photo."));
    } finally {
      setAvatarSaving(false);
    }
  };

  const handlePasswordChange = async (event) => {
    event.preventDefault();
    setPasswordError("");
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPasswordError(t("New passwords do not match."));
      return;
    }
    setPasswordSaving(true);
    try {
      await API.put("/auth/password", {
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password,
      });
      setPasswordForm({ current_password: "", new_password: "", confirm_password: "" });
      setPasswordModalOpen(false);
    } catch (error) {
      setPasswordError(error.response?.data?.message || t("Could not change password."));
    } finally {
      setPasswordSaving(false);
    }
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
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                aria-label={t("Open profile menu")}
                aria-expanded={profileMenuOpen}
                onClick={() => {
                  setProfileMenuOpen((open) => !open);
                  setProfileMessage("");
                }}
                className="flex items-center gap-3 rounded-lg px-2 py-1 transition-colors hover:bg-white/20"
              >
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-semibold text-slate-900">{user?.name || t("Admin User")}</p>
                  <p className="text-xs text-slate-800 capitalize">{t(user?.role_name || "Staff")}</p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-sky-200 bg-white text-xs font-bold text-primary">
                  {user?.avatar_url
                    ? <img src={getImageUrl(user.avatar_url)} alt="" className="h-full w-full object-cover" />
                    : user?.name?.charAt(0) || "A"}
                </span>
                <ChevronDown size={16} className="text-slate-700" />
              </button>
              {profileMenuOpen && (
                <div className="absolute right-0 top-full z-30 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
                  <div className="mb-3 border-b border-slate-100 px-2 pb-3">
                    <p className="font-semibold text-slate-900">{user?.name || t("Admin User")}</p>
                    <p className="truncate text-xs text-slate-500">{user?.email}</p>
                    <p className="mt-1 text-xs text-slate-500">{t(user?.role_name || "Staff")}</p>
                  </div>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={handleAvatarChange}
                  />
                  <button
                    type="button"
                    disabled={avatarSaving}
                    onClick={() => avatarInputRef.current?.click()}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    <Camera size={17} />
                    {avatarSaving ? t("Uploading...") : t("Upload profile photo")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPasswordError("");
                      setPasswordModalOpen(true);
                      setProfileMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <KeyRound size={17} />
                    {t("Change password")}
                  </button>
                  {profileMessage && <p role="status" className="px-3 pt-2 text-xs text-slate-600">{profileMessage}</p>}
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-3 pt-0 sm:px-4 lg:px-6">
          {children}
        </main>
      </div>
      {passwordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="change-password-title" className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 id="change-password-title" className="text-lg font-semibold text-slate-900">{t("Change password")}</h2>
              <button type="button" aria-label={t("Close")} onClick={() => setPasswordModalOpen(false)} className="rounded p-1 text-slate-500 hover:bg-slate-100">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handlePasswordChange} className="space-y-4">
              <label className="block text-sm font-medium text-slate-700">
                {t("Current password")}
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  value={passwordForm.current_password}
                  onChange={(event) => setPasswordForm({ ...passwordForm, current_password: event.target.value })}
                  className="input mt-1"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                {t("New password")}
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={passwordForm.new_password}
                  onChange={(event) => setPasswordForm({ ...passwordForm, new_password: event.target.value })}
                  className="input mt-1"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                {t("Confirm new password")}
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={passwordForm.confirm_password}
                  onChange={(event) => setPasswordForm({ ...passwordForm, confirm_password: event.target.value })}
                  className="input mt-1"
                />
              </label>
              {passwordError && <p role="alert" className="text-sm text-red-600">{passwordError}</p>}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setPasswordModalOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
                  {t("Cancel")}
                </button>
                <button type="submit" disabled={passwordSaving} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60">
                  {passwordSaving ? t("Saving...") : t("Update password")}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};

export default AdminLayout;
