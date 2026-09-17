const mongoose = require("mongoose");

const sectionSchema = new mongoose.Schema(
  {
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      required: true,
      index: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },

    sectionTeacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    capacity: {
      type: Number,
      default: 40,
      min: 1,
    },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE"],
      default: "ACTIVE",
    },
  },
  {
    timestamps: true,
  }
);

// Same class ke andar same section dobara nahi banega
sectionSchema.index(
  { class: 1, name: 1 },
  { unique: true }
);

module.exports = mongoose.model("Section", sectionSchema);