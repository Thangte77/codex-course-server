const express = require("express");
const multerImg = require("../middlewares/multer");
const userController = require("../controllers/userController");
const authMiddleware = require("../middlewares/userAuth");

const router = express.Router();

router.post(
  "/register",
  multerImg.single("profileImage"),
  userController.register,
);
router.post("/login", userController.login);

router.use(authMiddleware.protect);

router.get("/", userController.getAllUsers);
router.get("/:id", userController.getUserById);
router.put("/:id", multerImg.single("profileImage"), userController.updateUser);
router.delete("/:id", userController.deleteUser);
router.put("/:id/change-password", userController.changePassword);

module.exports = router;
