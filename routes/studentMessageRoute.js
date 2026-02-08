const express = require("express");
const router = express.Router();
const studentMessageController = require("../controllers/studentMessageController");

// Admin routes (for managing messages)
router.post("/create", studentMessageController.createStudentMessage);
router.get("/", studentMessageController.getAllStudentMessages);
router.get("/stats", studentMessageController.getMessageStats);
router.get("/:id", studentMessageController.getMessage);
router.put("/:id", studentMessageController.updateStudentMessage);
router.delete("/:id", studentMessageController.deleteStudentMessage);

// Student routes (for viewing messages)
router.get("/student/:studentId", studentMessageController.getStudentMessages);
router.post("/read/:messageId", studentMessageController.markAsRead);

// NEW ROUTES FOR "NEW" INDICATOR SYSTEM (like market)
router.get(
  "/last-update/:studentId",
  studentMessageController.getLastMessageUpdate,
);
router.get(
  "/new-count/:studentId",
  studentMessageController.getNewMessagesCount,
);
router.post(
  "/mark-seen/:messageId",
  studentMessageController.markMessageAsSeen,
);
router.post("/mark-all-seen", studentMessageController.markAllMessagesAsSeen);

module.exports = router;
