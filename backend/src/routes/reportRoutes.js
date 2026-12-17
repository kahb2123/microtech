const router = require("express").Router();
const { authenticate, authorizeRoles } = require("../middleware/auth");
const { salesReport, inventoryReport, expensesReport, profitLossReport } = require("../controllers/reportController");

router.get("/sales", authenticate, authorizeRoles("Super Admin","Administrator","Accountant","Sales Manager"), salesReport);
router.get("/inventory", authenticate, authorizeRoles("Super Admin","Administrator","Accountant","Inventory Manager"), inventoryReport);
router.get("/expenses", authenticate, authorizeRoles("Super Admin","Administrator","Accountant"), expensesReport);
router.get("/profit-loss", authenticate, authorizeRoles("Super Admin","Administrator","Accountant"), profitLossReport);

module.exports = router;
