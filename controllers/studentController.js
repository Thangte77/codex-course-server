const Student = require("../models/studentModel");
const Post = require("../models/postModel");

exports.createStudent = async (req, res) => {
  try {
    const { name, email, phone, password, notes, purchaseDate } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Name is required" });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({ message: "Email is required" });
    }

    if (!password || password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    const existingStudent = await Student.findOne({
      email: email.toLowerCase(),
    });
    if (existingStudent) {
      return res
        .status(400)
        .json({ message: "Student with this email already exists" });
    }

    const student = new Student({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone?.trim() || "",
      password: password,
      notes: notes || "",
      purchaseDate: purchaseDate || new Date(),
      role: "student",
      isActive: true,
    });

    await student.save();

    // Generate token for immediate login (optional)
    const token = student.generateAuthToken();

    const studentResponse = student.toObject();
    delete studentResponse.password;

    res.status(201).json({
      message: "Student created successfully",
      student: studentResponse,
      token: token, // Include token if you want auto-login
    });
  } catch (error) {
    console.error("Error creating student:", error);

    if (error.code === 11000) {
      return res
        .status(400)
        .json({ message: "Student with this email already exists" });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }

    res.status(500).json({ message: "Internal server error" });
  }
};

exports.getStudents = async (req, res) => {
  try {
    const students = await Student.find({})
      .select("-password")
      .populate("permissions.category", "title description price")
      .sort({ createdAt: -1 });

    res.json(students);
  } catch (error) {
    console.error("Error fetching students:", error);
    res.status(500).json({ message: "Failed to fetch students" });
  }
};

exports.updatePermissions = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { permissions } = req.body;

    if (!permissions || !Array.isArray(permissions)) {
      return res.status(400).json({ message: "Permissions array is required" });
    }

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    student.permissions = permissions.map((perm) => ({
      category: perm.category,
      canView: perm.canView || false,
      canEdit: perm.canEdit || false,
      canDelete: perm.canDelete || false,
      purchasePrice: perm.purchasePrice || 0,
      purchasedDate: perm.purchasedDate || new Date(),
    }));

    await student.save();

    const updatedStudent = await Student.findById(studentId)
      .select("-password")
      .populate("permissions.category", "title description price");

    res.json({
      message: "Permissions updated successfully",
      student: updatedStudent,
    });
  } catch (error) {
    console.error("Error updating permissions:", error);
    res.status(500).json({ message: "Failed to update permissions" });
  }
};

exports.updateStudent = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { name, email, phone, isActive, role } = req.body;

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    if (name !== undefined) student.name = name.trim();
    if (email !== undefined) student.email = email.toLowerCase().trim();
    if (phone !== undefined) student.phone = phone.trim();
    if (isActive !== undefined) student.isActive = isActive;
    if (role !== undefined) student.role = role;

    if (email && email.toLowerCase() !== student.email) {
      const existingStudent = await Student.findOne({
        email: email.toLowerCase(),
      });
      if (existingStudent && existingStudent._id.toString() !== studentId) {
        return res.status(400).json({ message: "Email already in use" });
      }
    }

    await student.save();

    const updatedStudent = await Student.findById(studentId)
      .select("-password")
      .populate("permissions.category", "title description");

    res.json({
      message: "Student updated successfully",
      student: updatedStudent,
    });
  } catch (error) {
    console.error("Error updating student:", error);

    if (error.code === 11000) {
      return res.status(400).json({ message: "Email already in use" });
    }

    res.status(500).json({ message: "Failed to update student" });
  }
};

exports.deleteStudent = async (req, res) => {
  try {
    const { studentId } = req.params;

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    await Student.findByIdAndDelete(studentId);

    res.json({ message: "Student deleted successfully" });
  } catch (error) {
    console.error("Error deleting student:", error);
    res.status(500).json({ message: "Failed to delete student" });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    student.password = newPassword;
    await student.save();

    res.json({ message: "Password reset successfully" });
  } catch (error) {
    console.error("Error resetting password:", error);
    res.status(500).json({ message: "Failed to reset password" });
  }
};

// Student Login
exports.loginStudent = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !email.trim()) {
      return res.status(400).json({ message: "Email is required" });
    }

    if (!password) {
      return res.status(400).json({ message: "Password is required" });
    }

    const student = await Student.findOne({
      email: email.toLowerCase().trim(),
    });

    if (!student) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    if (!student.isActive) {
      return res.status(400).json({ message: "Account is deactivated" });
    }

    const isPasswordValid = await student.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    // Update last login
    student.lastLogin = new Date();
    await student.save();

    // Generate token
    const token = student.generateAuthToken();

    const studentResponse = student.toObject();
    delete studentResponse.password;

    res.json({
      message: "Login successful",
      token,
      student: studentResponse,
    });
  } catch (error) {
    console.error("Error logging in:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Get Student Profile (Protected)
exports.getStudentProfile = async (req, res) => {
  try {
    // req.student is set by the protect middleware
    const student = await Student.findById(req.student._id)
      .select("-password")
      .populate("permissions.category", "title description");

    res.json(student);
  } catch (error) {
    console.error("Error getting profile:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Change Password (Protected)
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Both passwords are required" });
    }

    if (newPassword.length < 6) {
      return res
        .status(400)
        .json({ message: "New password must be at least 6 characters" });
    }

    const student = await Student.findById(req.student._id);

    // Verify current password
    const isMatch = await student.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    // Update password
    student.password = newPassword;
    await student.save();

    res.json({ message: "Password changed successfully" });
  } catch (error) {
    console.error("Error changing password:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Student Registration (Optional - if you want self-registration)
exports.registerStudent = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Name is required" });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({ message: "Email is required" });
    }

    if (!password || password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    // Check if student exists
    const existingStudent = await Student.findOne({
      email: email.toLowerCase(),
    });
    if (existingStudent) {
      return res.status(400).json({ message: "Email already registered" });
    }

    // Create new student - studentId will be auto-generated
    const student = new Student({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone?.trim() || "",
      password: password,
      role: "student",
      isActive: true,
      purchaseDate: new Date(),
    });

    await student.save();

    // Generate token
    const token = student.generateAuthToken();

    const studentResponse = student.toObject();
    delete studentResponse.password;

    res.status(201).json({
      message: "Registration successful",
      token,
      student: studentResponse,
    });
  } catch (error) {
    console.error("Error registering:", error);

    if (error.code === 11000) {
      return res.status(400).json({ message: "Email already registered" });
    }

    res.status(500).json({ message: "Server error" });
  }
};

// Get student's accessible categories
exports.getMyCategories = async (req, res) => {
  try {
    const student = await Student.findById(req.student._id).populate({
      path: "permissions.category",
      select: "title description price createdAt",
    });

    // Filter only categories student can view
    const accessibleCategories = student.permissions
      .filter((perm) => perm.canView)
      .map((perm) => ({
        category: perm.category,
        permissions: {
          canView: perm.canView,
          canEdit: perm.canEdit,
          canDelete: perm.canDelete,
        },
      }));

    res.json(accessibleCategories);
  } catch (error) {
    console.error("Error getting categories:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Get posts from categories student has access to
exports.getStudentPosts = async (req, res) => {
  try {
    const student = await Student.findById(req.student._id).populate(
      "permissions.category",
    );

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    // Get category IDs that student can view
    const accessibleCategoryIds = student.permissions
      .filter((perm) => perm.canView)
      .map((perm) => perm.category._id);

    if (accessibleCategoryIds.length === 0) {
      return res.json([]);
    }

    // Get posts from accessible categories
    const posts = await Post.find({
      category: { $in: accessibleCategoryIds },
    })
      .populate("category", "title price")
      .sort({ createdAt: -1 });

    res.json(posts);
  } catch (error) {
    console.error("Error fetching student posts:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
