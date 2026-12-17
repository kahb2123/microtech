const router = require("express").Router();
const { authenticate, authorizeRoles } = require("../middleware/auth");
const { auditLogList } = require("../controllers/auditLogController");

router.get("/", authenticate, authorizeRoles("Super Admin","Administrator"), auditLogList);

module.exports = router;
