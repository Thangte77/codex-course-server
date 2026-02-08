const express = require("express");
const router = express.Router();
const videoHistoryController = require("../controllers/videoHistoryController");
const { protect } = require("../middlewares/studentAuth");

// All routes require authentication
router.use(protect);

// Record video watch
router.post("/record", videoHistoryController.recordVideoWatch);

// Get watch history
router.get("/history", videoHistoryController.getWatchHistory);

// Get recently watched
router.get("/recent", videoHistoryController.getRecentlyWatched);

// Get watch statistics
router.get("/stats", videoHistoryController.getWatchStats);

// Clear history
router.delete("/clear", videoHistoryController.clearHistory);

// Remove specific video
router.delete("/remove/:videoId", videoHistoryController.removeFromHistory);

module.exports = router;
