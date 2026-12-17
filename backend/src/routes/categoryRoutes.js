const router = require("express").Router();
const { authenticate, authorizeRoles } = require("../middleware/auth");
const { categoryList, categoryCreate, categoryUpdate, categoryDelete } = require("../controllers/categoryController");

router.get("/", categoryList);
router.post("/", authenticate, authorizeRoles("Super Admin","Administrator","Inventory Manager"), categoryCreate);
router.put("/:id", authenticate, authorizeRoles("Super Admin","Administrator","Inventory Manager"), categoryUpdate);
router.delete("/:id", authenticate, authorizeRoles("Super Admin","Administrator"), categoryDelete);

module.exports = router;
