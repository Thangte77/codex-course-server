const mongoose = require("mongoose");

const videoHistorySchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    video: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "post", // CHANGED FROM "Post" to "post"
      required: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "category",
    },
    watchedAt: {
      type: Date,
      default: Date.now,
    },
    watchDuration: {
      type: Number, // Duration in seconds
      default: 0,
    },
    completed: {
      type: Boolean,
      default: false,
    },
    lastPosition: {
      type: Number, // Last playback position in seconds
      default: 0,
    },
    deviceInfo: {
      browser: String,
      os: String,
      platform: String,
    },
  },
  { timestamps: true },
);

// Index for quick student history lookup
videoHistorySchema.index({ student: 1, watchedAt: -1 });
videoHistorySchema.index({ student: 1, video: 1 }, { unique: true });

module.exports = mongoose.model("VideoHistory", videoHistorySchema);
