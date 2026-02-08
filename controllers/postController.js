const postModel = require("../models/postModel");
const cloudinary = require("../utils/cloudinary");

exports.createPost = async (req, res) => {
  const { title, description, category, video } = req.body;
  const { file } = req;

  let imageUrl;
  let publicId;

  if (!title || !title.trim()) {
    return res.status(400).json({ message: "Title is required" });
  }

  if (!category) {
    return res.status(400).json({ message: "Category is required" });
  }

  if (!video || !video.trim()) {
    return res.status(400).json({ message: "Video URL is required" });
  }

  if (!video.includes("drive.google.com")) {
    return res
      .status(400)
      .json({ message: "Please provide a valid Google Drive URL" });
  }

  if (!file) {
    return res.status(400).json({ message: "Thumbnail image is required" });
  }

  try {
    const post = new postModel({
      title: title.trim(),
      description: description?.trim() || "",
      category: category,
      video: video.trim(),
    });

    if (file) {
      const cloudinaryResponse = await cloudinary.uploader.upload(file.path, {
        folder: "video_thumbnails",
      });
      imageUrl = cloudinaryResponse.secure_url;
      publicId = cloudinaryResponse.public_id;
      post.image = { url: imageUrl, public_id: publicId };
    }

    await post.save();

    res.status(201).json({
      message: "Video uploaded successfully",
      post: post,
    });
  } catch (error) {
    if (publicId) {
      await cloudinary.uploader.destroy(publicId);
    }

    console.error("Error uploading video:", error);

    if (error.code === 11000) {
      return res
        .status(400)
        .json({ message: "Video with this title already exists" });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }

    res.status(500).json({ message: "Internal server error" });
  }
};

exports.getPosts = async (req, res) => {
  try {
    const posts = await postModel
      .find({})
      .populate("category", "title price")
      .sort({ createdAt: -1 });
    res.json(posts);
  } catch (error) {
    console.error("Error fetching posts:", error);
    res.status(500).json({ message: "Failed to fetch videos" });
  }
};

exports.updatePost = async (req, res) => {
  const { id } = req.params;
  const { title, description, category, video } = req.body;
  const { file } = req;

  try {
    const post = await postModel.findById(id);

    if (!post) {
      return res.status(404).json({ message: "Video not found" });
    }

    if (title !== undefined) post.title = title.trim();
    if (description !== undefined) post.description = description.trim();
    if (category !== undefined) post.category = category.trim();
    if (video !== undefined) post.video = video.trim();

    if (file) {
      if (post.image?.public_id) {
        await cloudinary.uploader.destroy(post.image.public_id);
      }

      const cloudinaryResponse = await cloudinary.uploader.upload(file.path, {
        folder: "video_thumbnails",
      });

      post.image = {
        url: cloudinaryResponse.secure_url,
        public_id: cloudinaryResponse.public_id,
      };
    }

    await post.save();
    res.json({
      message: "Video updated successfully",
      post: post,
    });
  } catch (error) {
    console.error("Error updating video:", error);

    if (error.code === 11000) {
      return res
        .status(400)
        .json({ message: "Video with this title already exists" });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }

    res.status(500).json({ message: "Internal server error" });
  }
};

exports.deletePost = async (req, res) => {
  const { id } = req.params;

  try {
    const post = await postModel.findById(id);

    if (!post) {
      return res.status(404).json({ message: "Video not found" });
    }
    if (post.image?.public_id) {
      await cloudinary.uploader.destroy(post.image.public_id);
    }

    await postModel.findByIdAndDelete(id);
    res.json({ message: "Video deleted successfully" });
  } catch (error) {
    console.error("Error deleting video:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
