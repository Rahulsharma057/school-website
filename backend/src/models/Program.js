const mongoose = require("mongoose");

const programSchema = new mongoose.Schema(
  {
    school: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      required: true,
      index: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    code: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },

    durationYears: {
      type: Number,
      required: true,
      min: 1,
      max: 6,
    },

    totalSemesters: {
      type: Number,
      required: true,
      min: 1,
    },

    programCoordinator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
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

// Same program same school me duplicate nahi hoga
programSchema.index(
  { school: 1, name: 1 },
  { unique: true }
);

// Code bhi same school me duplicate nahi hoga
programSchema.index(
  { school: 1, code: 1 },
  {
    unique: true,
    partialFilterExpression: {
      code: { $type: "string", $ne: "" },
    },
  }
);

module.exports =
  mongoose.models.Program ||
  mongoose.model("Program", programSchema);