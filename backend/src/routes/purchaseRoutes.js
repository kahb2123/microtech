const router = require("express").Router();
const { authenticate, authorizeRoles } = require("../middleware/auth");
const {
  purchaseList, purchaseGet, purchaseCreate, purchaseUpdate, purchaseDelete, purchaseReceive,
} = require("../controllers/purchaseController");

router.get("/", authenticate, purchaseList);
router.get("/:id", authenticate, purchaseGet);
router.post("/", authenticate, authorizeRoles("Super Admin","Administrator","Inventory Manager"), purchaseCreate);
router.put("/:id", authenticate, authorizeRoles("Super Admin","Administrator","Inventory Manager"), purchaseUpdate);
router.delete("/:id", authenticate, authorizeRoles("Super Admin","Administrator","Inventory Manager"), purchaseDelete);
router.post("/:id/receive", authenticate, authorizeRoles("Super Admin","Administrator","Inventory Manager"), purchaseReceive);

module.exports = router;
