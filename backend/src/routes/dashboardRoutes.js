const router = require("express").Router();
const { authenticate, authorizeRoles } = require("../middleware/auth");
const {
  dashboardOverview,
  dashboardSalesPerformance,
  dashboardSalesByCategory,
  dashboardRevenueExpenses,
  dashboardTopProducts,
  dashboardOrderStatus,
  dashboardInventoryOverview,
  dashboardRecentOrders,
  dashboardRecentActivities,
} = require("../controllers/dashboardController");

router.get("/overview", authenticate, authorizeRoles("Super Admin", "Administrator", "Inventory Manager", "Sales Manager", "Accountant"), dashboardOverview);
router.get("/sales-performance", authenticate, authorizeRoles("Super Admin", "Administrator", "Inventory Manager", "Sales Manager", "Accountant"), dashboardSalesPerformance);
router.get("/sales-by-category", authenticate, authorizeRoles("Super Admin", "Administrator", "Inventory Manager", "Sales Manager", "Accountant"), dashboardSalesByCategory);
router.get("/revenue-expenses", authenticate, authorizeRoles("Super Admin", "Administrator", "Inventory Manager", "Sales Manager", "Accountant"), dashboardRevenueExpenses);
router.get("/top-products", authenticate, authorizeRoles("Super Admin", "Administrator", "Inventory Manager", "Sales Manager", "Accountant"), dashboardTopProducts);
router.get("/order-status", authenticate, authorizeRoles("Super Admin", "Administrator", "Inventory Manager", "Sales Manager", "Accountant"), dashboardOrderStatus);
router.get("/inventory-overview", authenticate, authorizeRoles("Super Admin", "Administrator", "Inventory Manager", "Sales Manager", "Accountant"), dashboardInventoryOverview);
router.get("/recent-orders", authenticate, authorizeRoles("Super Admin", "Administrator", "Inventory Manager", "Sales Manager", "Accountant"), dashboardRecentOrders);
router.get("/recent-activities", authenticate, authorizeRoles("Super Admin", "Administrator", "Inventory Manager", "Sales Manager", "Accountant"), dashboardRecentActivities);

module.exports = router;
