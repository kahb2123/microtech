const router = require("express").Router();
const { authenticate } = require("../middleware/auth");
const { upload } = require("../middleware/upload");
const { login, me, logout, changePassword, updateAvatar } = require("../controllers/authController");

router.post("/login", login);
router.get("/me", authenticate, me);
router.post("/logout", authenticate, logout);
router.put("/password", authenticate, changePassword);
router.put("/avatar", authenticate, upload.single("avatar"), updateAvatar);

module.exports = router;
