const router = require("express").Router();
const { authenticate, authorizeRoles } = require("../middleware/auth");
const { serviceRequestList, serviceRequestCreate, serviceRequestUpdate } = require("../controllers/serviceRequestController");

router.get("/", authenticate, serviceRequestList);
router.post("/", authenticate, serviceRequestCreate);
router.put("/:id", authenticate, authorizeRoles("Super Admin","Administrator"), serviceRequestUpdate);

module.exports = router;
