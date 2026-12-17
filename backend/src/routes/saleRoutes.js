const router = require("express").Router();
const { authenticate, authorizeRoles } = require("../middleware/auth");
const { saleCreate, saleList, saleGet } = require("../controllers/saleController");

router.post("/", authenticate, authorizeRoles("Super Admin","Administrator","Sales Manager","Inventory Manager"), saleCreate);
router.get("/", authenticate, saleList);
router.get("/:id", authenticate, saleGet);

module.exports = router;
