import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CartProvider } from "./hooks/useCart";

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
import AdminFinance from "./admin/Finance";
import AdminReports from "./admin/Reports";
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

const PublicRoutes = ({ children }) => <PublicPage>{children}</PublicPage>;

const App = () => {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <div className="min-h-screen bg-page-bg">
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
                      <Route path="" element={<AdminDashboard />} />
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
                      <Route path="finance" element={<AdminFinance />} />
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
  );
};

export default App;
