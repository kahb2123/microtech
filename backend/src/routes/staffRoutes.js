const router = require("express").Router();
const { authenticate, authorizeRoles } = require("../middleware/auth");
const { userList, userCreate, userUpdate, userDelete } = require("../controllers/userController");

router.get("/", authenticate, authorizeRoles("Super Admin","Administrator"), userList);
router.post("/", authenticate, authorizeRoles("Super Admin","Administrator"), userCreate);
router.put("/:id", authenticate, authorizeRoles("Super Admin","Administrator"), userUpdate);
router.delete("/:id", authenticate, authorizeRoles("Super Admin","Administrator"), userDelete);

module.exports = router;
