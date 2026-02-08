const categoryModel = require("../models/categoryModel");
const cloudinary = require("../utils/cloudinary");

exports.createCategory = async (req, res) => {
  const { title, description, price } = req.body;
  const { file } = req;

  let imageUrl;
  let publicId;

  if (!title || !title.trim()) {
    return res.status(400).json({ message: "Title is required" });
  }

  const category = new categoryModel({
    title: title.trim(),
    description: description?.trim() || "",
    price: price || "0",
  });

  try {
    if (file) {
      const cloudinaryResponse = await cloudinary.uploader.upload(file.path, {
        folder: "categories_preset",
      });
      imageUrl = cloudinaryResponse.secure_url;
      publicId = cloudinaryResponse.public_id;
      category.image = { url: imageUrl, public_id: publicId };
    }

    await category.save();

    res.status(201).json({
      message: "Category created successfully",
      category: category,
    });
  } catch (error) {
    if (publicId) {
      await cloudinary.uploader.destroy(publicId);
    }

    console.error("Error creating category:", error);

    if (error.code === 11000) {
      return res
        .status(400)
        .json({ message: "Category with this title already exists" });
    }

    res.status(500).json({ message: "Internal server error" });
  }
};

exports.getCategories = async (req, res) => {
  try {
    const categories = await categoryModel.find({}).sort({ createdAt: -1 });
    res.json(categories);
  } catch (error) {
    console.error("Error fetching categories:", error);
    res.status(500).json({ message: "Failed to fetch categories" });
  }
};

exports.updateCategory = async (req, res) => {
  const { id } = req.params;
  const { title, description, price } = req.body;
  const { file } = req;

  try {
    const category = await categoryModel.findById(id);

    if (!category) {
      return res.status(404).json({ message: "Category not found" });
    }

    if (title !== undefined) category.title = title.trim();
    if (description !== undefined) category.description = description.trim();
    if (price !== undefined) category.price = price;

    if (file) {
      if (category.image?.public_id) {
        await cloudinary.uploader.destroy(category.image.public_id);
      }

      const cloudinaryResponse = await cloudinary.uploader.upload(file.path, {
        folder: "categories_preset",
      });

      category.image = {
        url: cloudinaryResponse.secure_url,
        public_id: cloudinaryResponse.public_id,
      };
    }

    await category.save();
    res.json({
      message: "Category updated successfully",
      category: category,
    });
  } catch (error) {
    console.error("Error updating category:", error);

    if (error.code === 11000) {
      return res
        .status(400)
        .json({ message: "Category with this title already exists" });
    }

    res.status(500).json({ message: "Internal server error" });
  }
};

exports.deleteCategory = async (req, res) => {
  const { id } = req.params;

  try {
    const category = await categoryModel.findById(id);

    if (!category) {
      return res.status(404).json({ message: "Category not found" });
    }

    if (category.image?.public_id) {
      await cloudinary.uploader.destroy(category.image.public_id);
    }

    await categoryModel.findByIdAndDelete(id);
    res.json({ message: "Category deleted successfully" });
  } catch (error) {
    console.error("Error deleting category:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Get the latest course update timestamp
exports.getLastUpdate = async (req, res) => {
  try {
    // Find the most recently updated category
    const latestCategory = await categoryModel
      .findOne({})
      .sort({ lastUpdated: -1 })
      .select("lastUpdated");

    if (!latestCategory) {
      return res.json({
        lastUpdate: null,
        message: "No courses found",
      });
    }

    res.json({
      lastUpdate: latestCategory.lastUpdated,
      message: "Latest update timestamp retrieved",
    });
  } catch (error) {
    console.error("Error fetching last update:", error);
    res.status(500).json({ message: "Failed to fetch last update" });
  }
};

// Mark all courses as seen (not new)
exports.markAllAsSeen = async (req, res) => {
  try {
    await categoryModel.updateMany(
      { isNewItem: true },
      { $set: { isNewItem: false } },
    );

    res.json({
      message: "All courses marked as seen",
      success: true,
    });
  } catch (error) {
    console.error("Error marking courses as seen:", error);
    res.status(500).json({
      message: "Failed to mark courses as seen",
      success: false,
    });
  }
};

// Get count of new courses
exports.getNewCoursesCount = async (req, res) => {
  try {
    const newCount = await categoryModel.countDocuments({ isNewItem: true });

    res.json({
      newCount,
      message: "New courses count retrieved",
    });
  } catch (error) {
    console.error("Error fetching new courses count:", error);
    res.status(500).json({ message: "Failed to fetch new courses count" });
  }
};

exports.markAsSeen = async (req, res) => {
  const { id } = req.params;

  try {
    const category = await categoryModel.findById(id);

    if (!category) {
      return res.status(404).json({ message: "Category not found" });
    }

    category.isNewItem = false;
    await category.save();

    res.json({
      message: "Course marked as seen",
      success: true,
    });
  } catch (error) {
    console.error("Error marking course as seen:", error);
    res.status(500).json({
      message: "Failed to mark course as seen",
      success: false,
    });
  }
};
