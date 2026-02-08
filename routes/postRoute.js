const express = require("express");
const multerImg = require("../middlewares/multer");
const postController = require("../controllers/postController");

const router = express.Router();

router.post("/create", multerImg.single("image"), postController.createPost);

router.get("/get", postController.getPosts);

router.put("/update/:id", multerImg.single("image"), postController.updatePost);

router.delete("/delete/:id", postController.deletePost);

module.exports = router;
