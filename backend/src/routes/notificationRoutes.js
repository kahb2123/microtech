const router = require("express").Router();
const { authenticate } = require("../middleware/auth");
const { notificationList, notificationMarkRead } = require("../controllers/notificationController");

router.get("/", authenticate, notificationList);
router.put("/:id/read", authenticate, notificationMarkRead);

module.exports = router;
