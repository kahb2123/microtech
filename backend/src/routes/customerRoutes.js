const router = require("express").Router();
const { authenticate, authorizeRoles } = require("../middleware/auth");
const { customerList, customerGet, customerCreate, customerUpdate } = require("../controllers/customerController");

router.get("/", authenticate, customerList);
router.get("/:id", authenticate, customerGet);
router.post("/", authenticate, authorizeRoles("Super Admin","Administrator","Sales Manager"), customerCreate);
router.put("/:id", authenticate, authorizeRoles("Super Admin","Administrator","Sales Manager"), customerUpdate);

module.exports = router;
