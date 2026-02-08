const VideoHistory = require("../models/videoHistoryModel");
const Post = require("../models/postModel");
const Student = require("../models/studentModel");

// Record video watch
exports.recordVideoWatch = async (req, res) => {
  try {
    const { videoId, watchDuration, completed, lastPosition } = req.body;
    const studentId = req.student._id;

    // Get video details
    const video = await Post.findById(videoId).populate("category");
    if (!video) {
      return res.status(404).json({ message: "Video not found" });
    }

    // Check if student has access to this video's category
    const student = await Student.findById(studentId);
    const hasAccess = student.permissions.some(
      (perm) =>
        perm.category.toString() === video.category._id.toString() &&
        perm.canView === true,
    );

    if (!hasAccess) {
      return res.status(403).json({ message: "No access to this video" });
    }

    // Record or update watch history
    const history = await VideoHistory.findOneAndUpdate(
      { student: studentId, video: videoId },
      {
        $set: {
          category: video.category._id,
          watchedAt: new Date(),
          watchDuration: watchDuration || 0,
          completed: completed || false,
          lastPosition: lastPosition || 0,
          deviceInfo: {
            browser: req.headers["user-agent"],
            os: req.headers["sec-ch-ua-platform"] || "Unknown",
            platform: req.headers["sec-ch-ua"] || "Unknown",
          },
        },
      },
      { upsert: true, new: true },
    ).populate("video", "title description video duration");

    res.json({
      message: "Watch recorded successfully",
      history,
    });
  } catch (error) {
    console.error("Error recording watch:", error);
    res.status(500).json({ message: "Failed to record watch" });
  }
};

// Get student's watch history
exports.getWatchHistory = async (req, res) => {
  try {
    const studentId = req.student._id;
    const { limit = 50, page = 1 } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const history = await VideoHistory.find({ student: studentId })
      .sort({ watchedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate({
        path: "video",
        select: "title description video duration image",
        populate: {
          path: "category",
          select: "title",
        },
      });

    const total = await VideoHistory.countDocuments({ student: studentId });

    res.json({
      history,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit)),
      hasMore: skip + history.length < total,
    });
  } catch (error) {
    console.error("Error fetching history:", error);
    res.status(500).json({ message: "Failed to fetch watch history" });
  }
};

// Clear watch history
exports.clearHistory = async (req, res) => {
  try {
    const studentId = req.student._id;

    await VideoHistory.deleteMany({ student: studentId });

    res.json({
      message: "Watch history cleared successfully",
      success: true,
    });
  } catch (error) {
    console.error("Error clearing history:", error);
    res.status(500).json({ message: "Failed to clear history" });
  }
};

// Remove specific video from history
exports.removeFromHistory = async (req, res) => {
  try {
    const studentId = req.student._id;
    const { videoId } = req.params;

    await VideoHistory.findOneAndDelete({
      student: studentId,
      video: videoId,
    });

    res.json({
      message: "Video removed from history",
      success: true,
    });
  } catch (error) {
    console.error("Error removing from history:", error);
    res.status(500).json({ message: "Failed to remove from history" });
  }
};

// Get recently watched videos
exports.getRecentlyWatched = async (req, res) => {
  try {
    const studentId = req.student._id;
    const limit = parseInt(req.query.limit) || 10;

    const recent = await VideoHistory.find({ student: studentId })
      .sort({ watchedAt: -1 })
      .limit(limit)
      .populate({
        path: "video",
        select: "title video duration image",
        populate: {
          path: "category",
          select: "title",
        },
      })
      .select("watchedAt watchDuration completed");

    res.json(recent);
  } catch (error) {
    console.error("Error fetching recent:", error);
    res.status(500).json({ message: "Failed to fetch recently watched" });
  }
};

// Get watch statistics
exports.getWatchStats = async (req, res) => {
  try {
    const studentId = req.student._id;

    const totalVideosWatched = await VideoHistory.countDocuments({
      student: studentId,
    });

    const completedVideos = await VideoHistory.countDocuments({
      student: studentId,
      completed: true,
    });

    const totalWatchTime = await VideoHistory.aggregate([
      { $match: { student: studentId } },
      { $group: { _id: null, total: { $sum: "$watchDuration" } } },
    ]);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const videosWatchedToday = await VideoHistory.countDocuments({
      student: studentId,
      watchedAt: { $gte: today },
    });

    res.json({
      totalVideosWatched,
      completedVideos,
      totalWatchTime: totalWatchTime[0]?.total || 0,
      videosWatchedToday,
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    res.status(500).json({ message: "Failed to fetch watch statistics" });
  }
};
