const router = require("express").Router();
const { authenticate, authorizeRoles } = require("../middleware/auth");
const { supplierList, supplierCreate, supplierUpdate } = require("../controllers/supplierController");

router.get("/", authenticate, supplierList);
router.post("/", authenticate, authorizeRoles("Super Admin","Administrator","Inventory Manager"), supplierCreate);
router.put("/:id", authenticate, authorizeRoles("Super Admin","Administrator","Inventory Manager"), supplierUpdate);

module.exports = router;
