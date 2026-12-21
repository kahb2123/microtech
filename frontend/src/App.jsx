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

const AdminProtected = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/admin/login" replace />;
  return children;
};

const App = () => {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <div className="min-h-screen bg-light">
            <Routes>
              {/* Public */}
              <Route path="/" element={<Home />} />
              <Route path="/products" element={<Products />} />
              <Route path="/products/:id" element={<ProductDetails />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/order-tracking" element={<OrderTracking />} />
              <Route path="/about" element={<About />} />
              <Route path="/about-us" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/services" element={<Services />} />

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
                      <Route path="purchases" element={<AdminPurchases />} />
                      <Route path="suppliers" element={<AdminSuppliers />} />
                      <Route path="customers" element={<AdminCustomers />} />
                      <Route path="finance" element={<AdminFinance />} />
                      <Route path="reports" element={<AdminReports />} />
                      <Route path="users" element={<AdminStaff />} />
                      <Route path="roles" element={<AdminRoles />} />
                      <Route path="contacts" element={<AdminContacts />} />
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
