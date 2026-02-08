const express = require("express");
const multerImg = require("../middlewares/multer");
const categoryController = require("../controllers/categoryController");

const router = express.Router();

router.post(
  "/create",
  multerImg.single("image"),
  categoryController.createCategory,
);

router.get("/get", categoryController.getCategories);
router.get("/last-update", categoryController.getLastUpdate);
router.get("/new-count", categoryController.getNewCoursesCount);
router.post("/mark-seen", categoryController.markAllAsSeen);
router.post("/mark-seen/:id", categoryController.markAsSeen);

router.put(
  "/update/:id",
  multerImg.single("image"),
  categoryController.updateCategory,
);

router.delete("/delete/:id", categoryController.deleteCategory);

module.exports = router;
