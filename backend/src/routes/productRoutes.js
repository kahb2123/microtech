const router = require("express").Router();
const { authenticate, authorizeRoles } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const { upload } = require("../middleware/upload");
const {
  productList, productPublicList, productGet, productCreate, productUpdate,
  productRemoveImage, productDelete, productToggleStatus
} = require("../controllers/productController");

router.get("/", productList);
router.get("/public", productPublicList);
router.get("/:id", productGet);
router.post("/", authenticate, authorizeRoles("Super Admin","Administrator","Inventory Manager"), upload.array("images", 10), productCreate);
router.put("/:id", authenticate, authorizeRoles("Super Admin","Administrator","Inventory Manager"), upload.array("images", 10), productUpdate);
router.delete("/:id", authenticate, authorizeRoles("Super Admin"), productDelete);
router.delete("/:id/images/:imageId", authenticate, authorizeRoles("Super Admin","Administrator","Inventory Manager"), productRemoveImage);
router.patch("/:id/status", authenticate, authorizeRoles("Super Admin","Administrator","Inventory Manager"), productToggleStatus);

module.exports = router;
