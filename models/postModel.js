const mongoose = require("mongoose");

const postSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "category",
      required: [true, "Category is required"],
    },

    video: {
      type: String,
      required: [true, "Video URL is required"],
      trim: true,
      validate: {
        validator: function (v) {
          return /^https?:\/\/drive\.google\.com\//.test(v);
        },
        message: "Please provide a valid Google Drive URL",
      },
    },

    image: {
      url: String,
      public_id: String,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("post", postSchema);
