const jwt = require("jsonwebtoken");
const Student = require("../models/studentModel");

const protect = async (req, res, next) => {
  try {
    // Get token from header
    const token = req.header("Authorization")?.replace("Bearer ", "");

    if (!token) {
      return res
        .status(401)
        .json({ message: "No token, authorization denied" });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "student123");

    // Get student from token
    const student = await Student.findById(decoded.id).select("-password");

    if (!student) {
      return res.status(401).json({ message: "Student not found" });
    }

    if (!student.isActive) {
      return res.status(401).json({ message: "Account is deactivated" });
    }

    // Update last login
    student.lastLogin = new Date();
    await student.save();

    req.student = student;
    next();
  } catch (error) {
    console.error("Auth error:", error);
    res.status(401).json({ message: "Token is not valid" });
  }
};

module.exports = { protect };
