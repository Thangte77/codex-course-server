const StudentMessage = require("../models/studentMessageModel");
const Student = require("../models/studentModel");

// Create a new message for students
exports.createStudentMessage = async (req, res) => {
  try {
    const {
      title,
      description,
      type = "info",
      priority = "medium",
      targetAudience = "all",
      specificStudents = [],
      sendEmail = false,
      expiresAt,
      createdBy,
    } = req.body;

    // Validation
    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Title is required",
      });
    }

    if (!description || !description.trim()) {
      return res.status(400).json({
        success: false,
        message: "Description is required",
      });
    }

    // If createdBy is an ObjectId string, convert it to object
    let creatorInfo = createdBy;

    // If createdBy is a string (ObjectId), create an object
    if (typeof createdBy === "string") {
      // Check if it's a valid ObjectId
      if (createdBy.match(/^[0-9a-fA-F]{24}$/)) {
        // It's an ObjectId, find the user
        const user =
          await Student.findById(createdBy).select("name email role");
        if (user) {
          creatorInfo = {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
          };
        } else {
          creatorInfo = {
            id: createdBy,
            name: "Administrator",
            role: "admin",
          };
        }
      } else {
        // It's not an ObjectId, use as is
        creatorInfo = {
          id: createdBy,
          name: "Administrator",
          role: "admin",
        };
      }
    }

    // Validate specific students if targetAudience is "specific"
    if (targetAudience === "specific" && specificStudents.length > 0) {
      const studentsExist = await Student.find({
        _id: { $in: specificStudents },
      });
      if (studentsExist.length !== specificStudents.length) {
        return res.status(400).json({
          success: false,
          message: "Some selected students do not exist",
        });
      }
    }

    const message = new StudentMessage({
      title: title.trim(),
      description: description.trim(),
      type,
      priority,
      targetAudience,
      specificStudents: targetAudience === "specific" ? specificStudents : [],
      createdBy: creatorInfo,
      sendEmail,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      lastUpdated: new Date(), // Set last updated timestamp
      seenBy: [], // Initialize empty seenBy array
    });

    await message.save();

    // Populate the specificStudents for response
    const populatedMessage = await StudentMessage.findById(
      message._id,
    ).populate("specificStudents", "name email");

    res.status(201).json({
      success: true,
      message: "Message created successfully",
      data: populatedMessage,
    });
  } catch (error) {
    console.error("Error creating student message:", error);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: Object.values(error.errors)[0].message,
      });
    }

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Update the getAllStudentMessages function
exports.getAllStudentMessages = async (req, res) => {
  try {
    console.log("=== GET ALL MESSAGES REQUEST ===");

    const {
      page = 1,
      limit = 10,
      type,
      targetAudience,
      priority,
      search,
      isActive,
    } = req.query;

    console.log("Query params:", {
      page,
      limit,
      type,
      targetAudience,
      priority,
      search,
      isActive,
    });

    // Build query object
    const query = {};

    // Type filter
    if (type && type !== "all") {
      query.type = type;
    }

    // Target audience filter
    if (targetAudience && targetAudience !== "all") {
      query.targetAudience = targetAudience;
    }

    // Priority filter
    if (priority && priority !== "all") {
      query.priority = priority;
    }

    // Active status filter
    if (isActive !== undefined && isActive !== "all") {
      query.isActive = isActive === "true";
    }

    // Search filter
    if (search && search.trim()) {
      query.$or = [
        { title: { $regex: search.trim(), $options: "i" } },
        { description: { $regex: search.trim(), $options: "i" } },
      ];
    }

    console.log("MongoDB query:", JSON.stringify(query, null, 2));

    // Get total count with filters
    const total = await StudentMessage.countDocuments(query);
    console.log("Total messages with filters:", total);

    // Calculate skip for pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get messages with filters and pagination
    const messages = await StudentMessage.find(query)
      .populate("specificStudents", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    console.log("Messages found:", messages.length);

    if (messages.length > 0) {
      console.log("First message sample:", {
        id: messages[0]._id,
        title: messages[0].title,
        type: messages[0].type,
        priority: messages[0].priority,
        audience: messages[0].targetAudience,
      });
    }

    res.json({
      success: true,
      messages,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalMessages: total,
        hasNextPage: page * limit < total,
        hasPrevPage: page > 1,
      },
    });
  } catch (error) {
    console.error("Error fetching student messages:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

// studentMessageController.js - Fix the getStudentMessages function
exports.getStudentMessages = async (req, res) => {
  try {
    const { studentId } = req.params;

    if (!studentId) {
      return res.status(400).json({
        success: false,
        message: "Student ID is required",
      });
    }

    // Get student's active status
    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    const studentStatus = student.isActive ? "active" : "inactive";

    // Build query
    const query = {
      isActive: true,
      $or: [
        { targetAudience: "all" },
        { targetAudience: studentStatus },
        {
          targetAudience: "specific",
          specificStudents: studentId,
        },
      ],
    };

    const messages = await StudentMessage.find(query)
      .populate("createdBy", "name email")
      .populate("specificStudents", "name email")
      .sort({ createdAt: -1 });

    // Add read status to each message
    const messagesWithReadStatus = messages.map((message) => {
      const isRead = message.seenBy.some(
        (seenRecord) =>
          seenRecord.studentId.toString() === studentId.toString(),
      );

      // Convert to plain object and add read field
      const messageObj = message.toObject();
      messageObj.read = isRead;

      return messageObj;
    });

    // Count unread messages
    let unreadCount = 0;
    for (const message of messages) {
      if (message.isNewForStudent(studentId)) {
        unreadCount++;
      }
    }

    console.log(
      `Found ${messages.length} messages for student ${studentId}, ${unreadCount} unread`,
    );

    res.json({
      success: true,
      messages: messagesWithReadStatus, // Use the array with read status
      newCount: unreadCount,
      totalCount: messages.length,
    });
  } catch (error) {
    console.error("Error fetching student messages:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch messages",
      error: error.message,
    });
  }
};

exports.getLastMessageUpdate = async (req, res) => {
  try {
    const studentId = req.params.studentId || req.studentId;

    if (!studentId) {
      return res.status(400).json({
        success: false,
        message: "Student ID is required",
      });
    }

    // Find the most recent message for this student
    const student = await Student.findById(studentId);
    const studentStatus = student.isActive ? "active" : "inactive";

    const query = {
      isActive: true,
      $or: [
        { targetAudience: "all" },
        { targetAudience: studentStatus },
        {
          targetAudience: "specific",
          specificStudents: studentId,
        },
      ],
    };

    const latestMessage = await StudentMessage.findOne(query)
      .sort({ lastUpdated: -1 })
      .select("lastUpdated createdAt");

    if (!latestMessage) {
      return res.json({
        lastUpdate: null,
        message: "No messages found",
        success: true,
      });
    }

    res.json({
      success: true,
      lastUpdate: latestMessage.lastUpdated || latestMessage.createdAt,
      message: "Latest message timestamp retrieved",
    });
  } catch (error) {
    console.error("Error fetching last message update:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch last update",
    });
  }
};

exports.markMessageAsSeen = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { studentId } = req.body;

    if (!studentId) {
      return res.status(400).json({
        success: false,
        message: "Student ID is required",
      });
    }

    const message = await StudentMessage.findById(messageId);
    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found",
      });
    }

    // Check if student has already seen this message
    const alreadySeen = message.seenBy.some(
      (record) => record.studentId.toString() === studentId.toString(),
    );

    if (!alreadySeen) {
      message.seenBy.push({
        studentId: studentId,
        seenAt: Date.now(),
      });
      await message.save();
    }

    res.json({
      success: true,
      message: "Message marked as seen",
      read: true,
    });
  } catch (error) {
    console.error("Error marking message as seen:", error);
    res.status(500).json({
      success: false,
      message: "Failed to mark message as seen",
    });
  }
};

exports.markAllMessagesAsSeen = async (req, res) => {
  try {
    const { studentId } = req.body;

    if (!studentId) {
      return res.status(400).json({
        success: false,
        message: "Student ID is required",
      });
    }

    // Get student
    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    const studentStatus = student.isActive ? "active" : "inactive";

    const query = {
      isActive: true,
      $or: [
        { targetAudience: "all" },
        { targetAudience: studentStatus },
        {
          targetAudience: "specific",
          specificStudents: studentId,
        },
      ],
    };

    const messages = await StudentMessage.find(query);

    // Mark each message as seen
    for (const message of messages) {
      const alreadySeen = message.seenBy.some(
        (record) => record.studentId.toString() === studentId.toString(),
      );

      if (!alreadySeen) {
        message.seenBy.push({
          studentId: studentId,
          seenAt: Date.now(),
        });
        await message.save();
      }
    }

    res.json({
      success: true,
      message: "All messages marked as seen",
      markedCount: messages.length,
    });
  } catch (error) {
    console.error("Error marking all messages as seen:", error);
    res.status(500).json({
      success: false,
      message: "Failed to mark all messages as seen",
    });
  }
};

exports.getNewMessagesCount = async (req, res) => {
  try {
    const studentId = req.params.studentId || req.studentId;

    if (!studentId) {
      return res.status(400).json({
        success: false,
        message: "Student ID is required",
      });
    }

    // Get student
    const student = await Student.findById(studentId);
    const studentStatus = student.isActive ? "active" : "inactive";

    const query = {
      isActive: true,
      $or: [
        { targetAudience: "all" },
        { targetAudience: studentStatus },
        {
          targetAudience: "specific",
          specificStudents: studentId,
        },
      ],
    };

    const messages = await StudentMessage.find(query);

    // Count new messages
    let newCount = 0;
    for (const message of messages) {
      if (message.isNewForStudent(studentId)) {
        newCount++;
      }
    }

    res.json({
      success: true,
      newCount: newCount,
      totalCount: messages.length,
      message: "New messages count retrieved",
    });
  } catch (error) {
    console.error("Error fetching new messages count:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch new messages count",
    });
  }
};

// Get single message details
exports.getMessage = async (req, res) => {
  try {
    const { id } = req.params;

    const message = await StudentMessage.findById(id)
      .populate("createdBy", "name email")
      .populate("specificStudents", "name email");

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found",
      });
    }

    res.json({
      success: true,
      message,
    });
  } catch (error) {
    console.error("Error fetching message:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Update message
exports.updateStudentMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const message = await StudentMessage.findById(id);
    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found",
      });
    }

    // Update allowed fields
    const allowedUpdates = [
      "title",
      "description",
      "type",
      "priority",
      "targetAudience",
      "isActive",
      "sendEmail",
      "expiresAt",
    ];
    allowedUpdates.forEach((field) => {
      if (updates[field] !== undefined) {
        message[field] = updates[field];
      }
    });

    // Handle specific students update
    if (updates.targetAudience === "specific" && updates.specificStudents) {
      message.specificStudents = updates.specificStudents;
    } else if (updates.targetAudience !== "specific") {
      message.specificStudents = [];
    }

    await message.save();

    res.json({
      success: true,
      message: "Message updated successfully",
      data: message,
    });
  } catch (error) {
    console.error("Error updating message:", error);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: Object.values(error.errors)[0].message,
      });
    }

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Delete message
exports.deleteStudentMessage = async (req, res) => {
  try {
    const { id } = req.params;

    const message = await StudentMessage.findByIdAndDelete(id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found",
      });
    }

    res.json({
      success: true,
      message: "Message deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting message:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Get message statistics for dashboard
exports.getMessageStats = async (req, res) => {
  try {
    const totalMessages = await StudentMessage.countDocuments();
    const activeMessages = await StudentMessage.countDocuments({
      isActive: true,
    });

    const messagesByType = await StudentMessage.aggregate([
      { $group: { _id: "$type", count: { $sum: 1 } } },
    ]);

    const messagesByPriority = await StudentMessage.aggregate([
      { $group: { _id: "$priority", count: { $sum: 1 } } },
    ]);

    const messagesByAudience = await StudentMessage.aggregate([
      { $group: { _id: "$targetAudience", count: { $sum: 1 } } },
    ]);

    res.json({
      success: true,
      stats: {
        totalMessages,
        activeMessages,
        messagesByType,
        messagesByPriority,
        messagesByAudience,
      },
    });
  } catch (error) {
    console.error("Error fetching message stats:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Mark message as read by student (optional - if you want read tracking)
exports.markAsRead = async (req, res) => {
  try {
    const { messageId } = req.params;
    const studentId = req.studentId;

    // Here you can implement read tracking
    // For example, create a separate model for read messages
    // For now, we'll just return success

    res.json({
      success: true,
      message: "Marked as read",
    });
  } catch (error) {
    console.error("Error marking message as read:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
