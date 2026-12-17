import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import { DollarSign, CreditCard, TrendingUp, Package, ShoppingCart, Users, AlertTriangle } from "lucide-react";
import StatCard from "../components/dashboard/StatCard";
import SalesPerformanceChart from "../components/dashboard/SalesPerformanceChart";
import SalesCategoryChart from "../components/dashboard/SalesCategoryChart";
import RevenueExpenseChart from "../components/dashboard/RevenueExpenseChart";
import TopProductsChart from "../components/dashboard/TopProductsChart";
import OrderStatusChart from "../components/dashboard/OrderStatusChart";
import InventoryOverviewChart from "../components/dashboard/InventoryOverviewChart";
import RecentOrdersTable from "../components/dashboard/RecentOrdersTable";

const viewRanges = {
  daily: "last30",
  weekly: "last12weeks",
  monthly: "last12months",
  yearly: "last5years",
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [salesPerformance, setSalesPerformance] = useState([]);
  const [salesByCategory, setSalesByCategory] = useState([]);
  const [revenueExpenses, setRevenueExpenses] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [orderStatus, setOrderStatus] = useState([]);
  const [inventoryOverview, setInventoryOverview] = useState([]);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeView, setActiveView] = useState("daily");

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({ range: viewRanges[activeView], view: activeView });
      const [overviewRes, perfRes, catRes, revRes, prodRes, statusRes, invRes, ordersRes] = await Promise.all([
        API.get(`/dashboard/overview?${params}`),
        API.get(`/dashboard/sales-performance?${params}`),
        API.get(`/dashboard/sales-by-category?${params}`),
        API.get(`/dashboard/revenue-expenses?${params}`),
        API.get(`/dashboard/top-products?${params}`),
        API.get(`/dashboard/order-status?${params}`),
        API.get(`/dashboard/inventory-overview`),
        API.get(`/dashboard/recent-orders?limit=5`),
      ]);

      setOverview(overviewRes.data.data || {});
      setSalesPerformance(perfRes.data.data || []);
      setSalesByCategory(catRes.data.data || []);
      setRevenueExpenses(revRes.data.data || []);
      setTopProducts(prodRes.data.data || []);
      setOrderStatus(statusRes.data.data || []);
      setInventoryOverview(invRes.data.data || []);
      setRecentOrders(ordersRes.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [activeView]);

  if (loading) {
    return (
      <div className="p-6 flex flex-col gap-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 animate-pulse">
              <div className="h-8 bg-gray-200 rounded w-full mb-2"></div>
              <div className="h-16 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-1/3"></div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-full mb-4"></div>
            <div className="h-32 bg-gray-200 rounded w-full"></div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-full mb-4"></div>
            <div className="h-32 bg-gray-200 rounded w-full"></div>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-full mb-4"></div>
            <div className="h-32 bg-gray-200 rounded w-full"></div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-full mb-4"></div>
            <div className="h-32 bg-gray-200 rounded w-full"></div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-full mb-4"></div>
          <div className="h-32 bg-gray-200 rounded w-full"></div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-full mb-4"></div>
          <div className="h-32 bg-gray-200 rounded w-full"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 flex flex-col items-center justify-center min-h-[400px]">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 text-center max-w-md w-full">
          <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center text-red-600 mx-auto mb-4">
            <AlertTriangle size={24} />
          </div>
          <h3 className="font-semibold text-dark mb-2">Unable to Load Dashboard</h3>
          <p className="text-sm text-gray-600 mb-6">{error}</p>
          <button onClick={fetchDashboard} className="w-full btn-primary">Retry</button>
        </div>
      </div>
    );
  }

  const stats = [
    {
      title: "Total Sales",
      value: overview?.total_sales || 0,
      subtitle: `${overview?.sales_count || 0} sales in period`,
      icon: DollarSign,
      color: "text-primary",
      bg: "bg-blue-50",
    },
    {
      title: "Payments Received",
      value: overview?.total_revenue || 0,
      subtitle: `${overview?.payment_count || 0} sales with payments`,
      icon: CreditCard,
      color: "text-green-600",
      bg: "bg-green-50",
    },
    {
      title: "Net Profit",
      value: overview?.net_profit || 0,
      subtitle: `${overview?.profit_margin || 0}% margin`,
      icon: TrendingUp,
      color: overview?.net_profit >= 0 ? "text-green-600" : "text-red-600",
      bg: overview?.net_profit >= 0 ? "bg-green-50" : "bg-red-50",
    },
    {
      title: "Total Products",
      value: overview?.total_products || 0,
      subtitle: `${overview?.total_stock || 0} in stock`,
      icon: Package,
      currency: false,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      title: "Pending Orders",
      value: overview?.pending_orders || 0,
      subtitle: `Br ${(overview?.pending_order_value || 0).toLocaleString()} value`,
      icon: ShoppingCart,
      currency: false,
      color: "text-yellow-600",
      bg: "bg-yellow-50",
    },
    {
      title: "Total Customers",
      value: overview?.total_customers || 0,
      subtitle: `${overview?.new_customers || 0} new this period`,
      icon: Users,
      currency: false,
      color: "text-indigo-600",
      bg: "bg-indigo-50",
    },
  ];

  return (
    <div className="space-y-6 p-3 sm:p-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {stats.map((stat, i) => (
          <StatCard key={i} {...stat} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <SalesPerformanceChart data={salesPerformance} view={activeView} onViewChange={setActiveView} />
        </div>
        <div className="lg:col-span-5">
          <SalesCategoryChart data={salesByCategory} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RevenueExpenseChart data={revenueExpenses} />
        <TopProductsChart data={topProducts} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <OrderStatusChart data={orderStatus} />
        <InventoryOverviewChart data={inventoryOverview} />
      </div>

      <div>
        <RecentOrdersTable orders={recentOrders} onViewAll={() => navigate("/admin/orders")} />
      </div>
    </div>
  );
};

export default AdminDashboard;
