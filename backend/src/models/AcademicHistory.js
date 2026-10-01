const mongoose = require("mongoose");

const academicHistorySchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      required: true, // us saal jis class mein tha
    },
    // Proper ref alongside the legacy string below, so this record is
    // tied to a concrete AcademicSession instead of relying only on a
    // free-text year label.
    academicSession: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AcademicSession",
      default: null,
    },
    rollNumber: {
      type: String,
      required: true,
    },
    academicYear: {
      type: String,
      required: true, // e.g. "2025-2026" — display label
    },
    result: {
      type: String,
      enum: ["PROMOTED", "HOLD_BACK", "FAILED", "CONDITIONAL_PROMOTION", "GRADUATED", "LEFT"],
      required: true,
    },
    remarks: {
      type: String,
      default: "",
      trim: true,
    },
    promotedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AcademicHistory", academicHistorySchema);