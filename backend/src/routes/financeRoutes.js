const router = require("express").Router();
const { authenticate, authorizeRoles } = require("../middleware/auth");
const { financeOverview, incomeList, incomeCreate, expenseCategoryList, expenseList, expenseCreate, profitLoss, cashFlow } = require("../controllers/financeController");

router.get("/overview", authenticate, authorizeRoles("Super Admin","Administrator","Accountant"), financeOverview);
router.get("/income", authenticate, authorizeRoles("Super Admin","Administrator","Accountant"), incomeList);
router.post("/income", authenticate, authorizeRoles("Super Admin","Administrator","Accountant"), incomeCreate);
router.get("/expense-categories", authenticate, authorizeRoles("Super Admin","Administrator","Accountant"), expenseCategoryList);
router.get("/expenses", authenticate, authorizeRoles("Super Admin","Administrator","Accountant"), expenseList);
router.post("/expenses", authenticate, authorizeRoles("Super Admin","Administrator","Accountant"), expenseCreate);
router.get("/profit-loss", authenticate, authorizeRoles("Super Admin","Administrator","Accountant"), profitLoss);
router.get("/cash-flow", authenticate, authorizeRoles("Super Admin","Administrator","Accountant"), cashFlow);

module.exports = router;
