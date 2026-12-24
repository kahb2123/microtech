import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CartProvider } from "./hooks/useCart";
import { LanguageProvider, useLanguage } from "./context/LanguageContext";
import { useEffect } from "react";

// Public pages
import Home from "./pages/customer/Home";
import Products from "./pages/customer/Products";
import ProductDetails from "./pages/customer/ProductDetails";
import Cart from "./pages/customer/Cart";
import Checkout from "./pages/customer/Checkout";
import OrderTracking from "./pages/customer/OrderTracking";
import About from "./pages/customer/About";
import Contact from "./pages/customer/Contact";
import Services from "./pages/customer/Services";

// Public layout wrapper
import PublicPage from "./components/PublicPage";

// Admin pages
import AdminLayout from "./layouts/AdminLayout";
import AdminLogin from "./admin/Login";
import StaffLogin from "./admin/StaffLogin";
import AdminDashboard from "./admin/Dashboard";
import AdminProducts from "./admin/Products";
import AdminCategories from "./admin/Categories";
import AdminInventory from "./admin/Inventory";
import AdminOrders from "./admin/Orders";
import AdminSales from "./admin/Sales";
import AdminPurchases from "./admin/Purchases";
import AdminSuppliers from "./admin/Suppliers";
import AdminCustomers from "./admin/Customers";
import AdminReports from "./admin/Reports";
import AdminFinancialManagement from "./admin/finance/FinancialManagement";
import AdminIncome from "./admin/finance/Income";
import AdminExpenses from "./admin/finance/Expenses";
import AdminFinancialReports from "./admin/finance/FinancialReports";
import AdminStaff from "./admin/Staff";
import AdminRoles from "./admin/Roles";
import AdminContacts from "./admin/Contacts";
import AdminHomepage from "./admin/HomepageManagement";
import AdminHomepageSections from "./admin/HomepageSections";
import AdminHomepageHero from "./admin/HomepageHero";
import AdminHomepageBanners from "./admin/HomepageBanners";
import AdminHomepageMedia from "./admin/HomepageMedia";
import AdminHomepagePreview from "./admin/HomepagePreview";
import AdminPos from "./admin/Pos";
import AdminMySales from "./admin/MySales";
import AdminMyDailySales from "./admin/MyDailySales";
import AdminMySalesSummary from "./admin/MySalesSummary";

const AdminProtected = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/admin/login" replace />;
  return children;
};

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const AdminHome = () => {
  const { hasPermission } = useAuth();
  const { t } = useLanguage();

  if (hasPermission("view_dashboard")) return <AdminDashboard />;

  const availablePages = [
    ["manage_users", "users"],
    ["manage_products", "products"],
    ["manage_categories", "categories"],
    ["manage_inventory", "inventory"],
    ["manage_orders", "orders"],
    ["manage_sales", "sales"],
    ["pos_sale", "pos"],
    ["view_own_sales", "my-sales"],
    ["manage_purchases", "purchases"],
    ["manage_suppliers", "suppliers"],
    ["manage_customers", "customers"],
    ["manage_finance", "finance"],
    ["view_reports", "reports"],
    ["manage_contacts", "contacts"],
    ["manage_homepage", "homepage"],
  ];
  const firstAllowedPage = availablePages.find(([permission]) => hasPermission(permission));

  if (firstAllowedPage) return <Navigate to={`/admin/${firstAllowedPage[1]}`} replace />;
  return <div className="p-6 text-center text-gray-600">{t("You don't have permission to access any pages.")}</div>;
};

const App = () => {
  return (
    <LanguageProvider>
      <AuthProvider>
        <CartProvider>
          <BrowserRouter future={{ v7_relativeSplatPath: true }}>
            <div className="min-h-screen bg-page-bg">
              <ScrollToTop />
              <Routes>
              {/* Public */}
              <Route path="/" element={<PublicPage><Home /></PublicPage>} />
              <Route path="/products" element={<PublicPage><Products /></PublicPage>} />
              <Route path="/products/:id" element={<PublicPage><ProductDetails /></PublicPage>} />
              <Route path="/cart" element={<PublicPage><Cart /></PublicPage>} />
              <Route path="/checkout" element={<PublicPage><Checkout /></PublicPage>} />
              <Route path="/order-tracking" element={<PublicPage><OrderTracking /></PublicPage>} />
              <Route path="/about" element={<PublicPage><About /></PublicPage>} />
              <Route path="/about-us" element={<PublicPage><About /></PublicPage>} />
              <Route path="/contact" element={<PublicPage><Contact /></PublicPage>} />
              <Route path="/services" element={<PublicPage><Services /></PublicPage>} />

              {/* Admin */}
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/staff/login" element={<StaffLogin />} />
              <Route path="/admin/*" element={
                <AdminProtected>
                  <AdminLayout>
                    <Routes>
                      <Route path="" element={<AdminHome />} />
                      <Route path="products" element={<AdminProducts />} />
                      <Route path="categories" element={<AdminCategories />} />
                      <Route path="inventory" element={<AdminInventory />} />
                      <Route path="orders" element={<AdminOrders />} />
                      <Route path="sales" element={<AdminSales />} />
                      <Route path="pos" element={<AdminPos />} />
                      <Route path="my-sales" element={<AdminMySales />} />
                      <Route path="my-daily-sales" element={<AdminMyDailySales />} />
                      <Route path="my-sales-summary" element={<AdminMySalesSummary />} />
                      <Route path="purchases" element={<AdminPurchases />} />
                      <Route path="suppliers" element={<AdminSuppliers />} />
                      <Route path="customers" element={<AdminCustomers />} />
                      <Route path="finance" element={<AdminFinancialManagement />}>
                        <Route index element={<Navigate to="income" replace />} />
                        <Route path="income" element={<AdminIncome />} />
                        <Route path="expenses" element={<AdminExpenses />} />
                        <Route path="reports" element={<AdminFinancialReports />} />
                      </Route>
                      <Route path="reports" element={<AdminReports />} />
                      <Route path="users" element={<AdminStaff />} />
                      <Route path="roles" element={<AdminRoles />} />
                      <Route path="contacts" element={<AdminContacts />} />
                      <Route path="homepage" element={<AdminHomepage />} />
                      <Route path="homepage/sections" element={<AdminHomepageSections />} />
                      <Route path="homepage/hero" element={<AdminHomepageHero />} />
                      <Route path="homepage/banners" element={<AdminHomepageBanners />} />
                      <Route path="homepage/media" element={<AdminHomepageMedia />} />
                      <Route path="homepage/preview" element={<AdminHomepagePreview />} />
                    </Routes>
                  </AdminLayout>
                </AdminProtected>
              } />
              </Routes>
            </div>
          </BrowserRouter>
        </CartProvider>
      </AuthProvider>
    </LanguageProvider>
  );
};

export default App;
