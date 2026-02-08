const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const morgan = require("morgan");
require("dotenv").config();

const postRoute = require("./routes/postRoute");
const categoryRoute = require("./routes/categoryRoute");
const studentRoute = require("./routes/studentRoute");
const userRoute = require("./routes/userRoute");
const videoHistoryRoutes = require("./routes/videoHistoryRoutes");
const studentMessageRoute = require("./routes/studentMessageRoute");

const app = express();

app.use(express.json());
app.use(cors());
app.use(morgan("dev"));

app.use("/api/post", postRoute);
app.use("/api/category", categoryRoute);
app.use("/api/student", studentRoute);
app.use("/api/users", userRoute);
app.use("/api/video-history", videoHistoryRoutes);
app.use("/api/student-messages", studentMessageRoute);

const PORT = process.env.PORT || 5000;

const createDefaultAdmin = async () => {
  try {
    const User = require("./models/userModel");

    const adminExists = await User.findOne({ email: "admin@example.com" });

    if (!adminExists) {
      const adminUser = new User({
        name: "Administrator",
        email: "admin@example.com",
        password: "admin123",
        role: "admin",
        isActive: true,
      });

      await adminUser.save();
    } else {
      console.log("Admin user already exists in database");
    }
  } catch (error) {
    console.error("Error creating default admin:", error);
  }
};

mongoose
  .connect(process.env.MONGO_URL)
  .then(async () => {
    await createDefaultAdmin();

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.log("Database connection failed:", error);
  });
