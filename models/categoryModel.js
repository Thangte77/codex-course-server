const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    price: {
      type: String,
      default: "0",
    },
    image: {
      url: String,
      public_id: String,
    },
    isNewItem: {
      type: Boolean,
      default: true,
    },
    lastUpdated: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

categorySchema.pre("save", function (next) {
  this.lastUpdated = Date.now();

  if (this.isNew) {
    this.isNewItem = true;
  }

  next();
});

module.exports = mongoose.model("category", categorySchema);
