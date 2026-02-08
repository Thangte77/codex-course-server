const express = require("express");
const studentController = require("../controllers/studentController");
const { protect } = require("../middlewares/studentAuth");

const router = express.Router();

router.post("/login", studentController.loginStudent);
router.post("/register", studentController.registerStudent);

router.get("/profile", protect, studentController.getStudentProfile);
router.get("/my-categories", protect, studentController.getMyCategories);
router.post("/change-password", protect, studentController.changePassword);
router.get("/my-posts", protect, studentController.getStudentPosts);

router.post("/create", studentController.createStudent);
router.get("/get", studentController.getStudents);
router.put("/update/:studentId", studentController.updateStudent);
router.delete("/delete/:studentId", studentController.deleteStudent);
router.put("/reset-password/:studentId", studentController.resetPassword);
router.put("/permissions/:studentId", studentController.updatePermissions);

module.exports = router;
