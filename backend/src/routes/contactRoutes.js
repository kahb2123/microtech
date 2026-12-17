const router = require("express").Router();
const { authenticate, authorizeRoles } = require("../middleware/auth");
const { contactList, contactCreate, contactUpdateStatus } = require("../controllers/contactController");

router.post("/", contactCreate);
router.get("/", authenticate, authorizeRoles("Super Admin","Administrator"), contactList);
router.put("/:id/status", authenticate, authorizeRoles("Super Admin","Administrator"), contactUpdateStatus);

module.exports = router;
