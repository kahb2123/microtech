const router = require("express").Router();
const { authenticate, authorizeRoles } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const { upload } = require("../middleware/upload");
const {
  productList, productPublicList, productGet, productCreate, productUpdate,
  productRemoveImage, productDelete, productToggleStatus
} = require("../controllers/productController");
const {
  productPriceOptions, productPriceCandidates, productPricePreview,
  applyBulkPriceChanges, productPriceHistory, rollbackBulkPriceBatch
} = require("../controllers/productPriceController");
const { authorizePermission } = require("../middleware/rbac");

router.get("/", productList);
router.get("/public", productPublicList);
router.get("/bulk-price/options", authenticate, authorizePermission("manage_products"), productPriceOptions);
router.get("/bulk-price/candidates", authenticate, authorizePermission("manage_products"), productPriceCandidates);
router.post("/bulk-price/preview", authenticate, authorizePermission("manage_products"), productPricePreview);
router.post("/bulk-price/apply", authenticate, authorizePermission("manage_products"), applyBulkPriceChanges);
router.get("/bulk-price/history", authenticate, authorizePermission("manage_products"), productPriceHistory);
router.post("/bulk-price/history/:batchRef/rollback", authenticate, authorizePermission("manage_products"), rollbackBulkPriceBatch);
router.get("/:id", productGet);
router.post("/", authenticate, authorizeRoles("Super Admin","Administrator","Inventory Manager"), upload.array("images", 10), productCreate);
router.put("/:id", authenticate, authorizeRoles("Super Admin","Administrator","Inventory Manager"), upload.array("images", 10), productUpdate);
router.delete("/:id", authenticate, authorizeRoles("Super Admin"), productDelete);
router.delete("/:id/images/:imageId", authenticate, authorizeRoles("Super Admin","Administrator","Inventory Manager"), productRemoveImage);
router.patch("/:id/status", authenticate, authorizeRoles("Super Admin","Administrator","Inventory Manager"), productToggleStatus);

module.exports = router;
