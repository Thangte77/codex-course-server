const mongoose = require("mongoose");

const studentMessageSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    type: {
      type: String,
      enum: ["info", "success", "warning", "error", "announcement"],
      default: "info",
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
    },
    targetAudience: {
      type: String,
      enum: ["all", "active", "inactive", "specific"],
      default: "all",
    },
    specificStudents: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Student",
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    sendEmail: {
      type: Boolean,
      default: false,
    },
    expiresAt: {
      type: Date,
    },
    // Track which students have seen this message
    seenBy: [
      {
        studentId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Student",
        },
        seenAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    lastUpdated: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// Indexes
studentMessageSchema.index({ isActive: 1, targetAudience: 1, createdAt: -1 });
studentMessageSchema.index({ specificStudents: 1 });
studentMessageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
studentMessageSchema.index({ lastUpdated: -1 });

// Virtual for formatted date
studentMessageSchema.virtual("formattedDate").get(function () {
  return this.createdAt.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
});

// Method to check if message is new for a specific student
studentMessageSchema.methods.isNewForStudent = function (studentId) {
  // If student has seen it (record exists in seenBy), it's NOT new
  const hasSeen = this.seenBy.some(
    (record) => record.studentId.toString() === studentId.toString(),
  );
  return !hasSeen; // If they haven't seen it, it's new
};

// Method to mark message as seen for a student
studentMessageSchema.methods.markAsSeenForStudent = async function (studentId) {
  // Check if already seen
  const alreadySeen = this.seenBy.some(
    (record) => record.studentId.toString() === studentId.toString(),
  );

  if (!alreadySeen) {
    this.seenBy.push({
      studentId: studentId,
      seenAt: Date.now(),
    });
    await this.save();
  }
};

module.exports = mongoose.model("StudentMessage", studentMessageSchema);
