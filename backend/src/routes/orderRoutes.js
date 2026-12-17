const router = require("express").Router();
const { authenticate, authorizeRoles } = require("../middleware/auth");
const { orderCreate, orderList, orderGet, orderUpdateStatus, orderTrack } = require("../controllers/orderController");

router.post("/", authenticate, orderCreate);
router.get("/", authenticate, orderList);
router.get("/:id", authenticate, orderGet);
router.get("/track/:id", orderTrack);
router.put("/:id/status", authenticate, authorizeRoles("Super Admin","Administrator","Sales Manager"), orderUpdateStatus);

module.exports = router;
