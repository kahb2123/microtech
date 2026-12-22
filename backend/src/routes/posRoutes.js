const router = require("express").Router();
const { authenticate, authorizeRoles } = require("../middleware/auth");
const {
  posCreateSale,
  posListMySales,
  posMyDailySales,
  posMySalesSummary,
  posReceiptSale,
} = require("../controllers/posController");

router.post("/sales", authenticate, authorizeRoles("Super Admin", "Administrator", "Sales Manager", "Inventory Manager"), posCreateSale);
router.get("/my-sales", authenticate, posListMySales);
router.get("/my-daily-sales", authenticate, posMyDailySales);
router.get("/my-sales-summary", authenticate, posMySalesSummary);
router.get("/receipt/:id", authenticate, posReceiptSale);

module.exports = router;
