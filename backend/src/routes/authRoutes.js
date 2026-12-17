const router = require("express").Router();
const { authenticate } = require("../middleware/auth");
const { login, me, logout } = require("../controllers/authController");

router.post("/login", login);
router.get("/me", authenticate, me);
router.post("/logout", authenticate, logout);

module.exports = router;
