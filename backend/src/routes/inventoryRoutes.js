const router = require("express").Router();
const { authenticate, authorizeRoles } = require("../middleware/auth");
const {
  inventoryList, inventoryBatches, inventorySummary, lowStock, outOfStock,
  stockAdjustment, updateMinimumStock, movementsList
} = require("../controllers/inventoryController");

router.get("/", authenticate, inventoryList);
router.get("/summary", authenticate, inventorySummary);
router.get("/low-stock", authenticate, lowStock);
router.get("/out-of-stock", authenticate, outOfStock);
router.get("/:productId/batches", authenticate, inventoryBatches);
router.post("/adjustments", authenticate, authorizeRoles("Super Admin","Administrator","Inventory Manager"), stockAdjustment);
router.patch("/:productId/minimum", authenticate, authorizeRoles("Super Admin","Administrator","Inventory Manager"), updateMinimumStock);
router.get("/movements", authenticate, movementsList);

module.exports = router;
