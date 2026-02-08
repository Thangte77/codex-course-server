const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const studentSchema = new mongoose.Schema(
  {
    studentId: {
      type: String,
      unique: true,
      trim: true,
      index: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"],
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
    },
    purchaseDate: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
      default: "",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    permissions: [
      {
        category: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "category",
        },
        canView: {
          type: Boolean,
          default: true,
        },
        canEdit: {
          type: Boolean,
          default: false,
        },
        canDelete: {
          type: Boolean,
          default: false,
        },
        purchasedDate: {
          type: Date,
          default: Date.now,
        },
        purchasePrice: {
          type: Number,
          default: 0,
        },
      },
    ],
    role: {
      type: String,
      enum: ["student", "admin"],
      default: "student",
    },
    lastLogin: {
      type: Date,
    },
  },
  { timestamps: true },
);

// Generate unique student ID before saving
studentSchema.pre("save", async function (next) {
  // Only generate studentId if it's a new student and not already set
  if (this.isNew && !this.studentId) {
    try {
      const prefix = "STU";
      const year = new Date().getFullYear().toString().slice(-2);
      const month = (new Date().getMonth() + 1).toString().padStart(2, "0");

      // Find the last student with similar pattern
      const lastStudent = await mongoose
        .model("Student")
        .findOne({
          studentId: new RegExp(`^${prefix}${year}${month}`),
        })
        .sort({ studentId: -1 })
        .exec();

      let sequence = 1;
      if (lastStudent && lastStudent.studentId) {
        // Extract sequence number from studentId (last 3 digits)
        const lastSequence = parseInt(lastStudent.studentId.slice(-3)) || 0;
        sequence = lastSequence + 1;
      }

      // Format: STU2312001 (STU + Year(2) + Month(2) + Sequence(3))
      this.studentId = `${prefix}${year}${month}${sequence.toString().padStart(3, "0")}`;
    } catch (error) {
      console.error("Error generating student ID:", error);
      // Fallback: timestamp-based ID
      this.studentId = `STU${Date.now().toString().slice(-8)}`;
    }
  }

  // Hash password if modified
  if (!this.isModified("password")) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

studentSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

studentSchema.methods.generateAuthToken = function () {
  const token = jwt.sign(
    {
      id: this._id,
      studentId: this.studentId,
      email: this.email,
      role: this.role,
      name: this.name,
    },
    process.env.JWT_SECRET || "student123",
    { expiresIn: "30d" },
  );
  return token;
};

module.exports = mongoose.model("Student", studentSchema);
