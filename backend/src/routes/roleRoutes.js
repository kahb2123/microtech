const router = require("express").Router();
const { authenticate, authorizeRoles } = require("../middleware/auth");
const { roleList, rolePermissions, roleUpdatePermissions } = require("../controllers/roleController");

router.get("/", authenticate, authorizeRoles("Super Admin"), roleList);
router.get("/:id/permissions", authenticate, authorizeRoles("Super Admin","Administrator"), rolePermissions);
router.put("/:id/permissions", authenticate, authorizeRoles("Super Admin"), roleUpdatePermissions);

module.exports = router;
