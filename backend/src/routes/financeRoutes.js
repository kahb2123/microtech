const express = require("express");
const router = express.Router();
const { authenticate, authorizeRoles } = require("../middleware/auth");
const financeController = require("../controllers/financeController");

router.get("/income", authenticate, financeController.listIncome);
router.post("/income", authenticate, authorizeRoles("Super Admin", "Administrator"), financeController.createIncome);
router.get("/expenses", authenticate, financeController.listExpenses);
router.post("/expenses", authenticate, financeController.createExpense);
router.get("/dashboard", authenticate, financeController.financialDashboard);
router.get("/reports", authenticate, financeController.financialReports);
router.post("/auto-income", authenticate, financeController.createAutoIncome);

module.exports = router;
