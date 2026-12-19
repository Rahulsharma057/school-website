const mongoose = require("mongoose");

const leaveRequestSchema = new mongoose.Schema(
  {
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    fromDate: { type: Date, required: true },
    toDate: { type: Date, required: true },
    reason: { type: String, required: true },
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
    },
    leaveType: {
      type: String,
      enum: ["PAID", "UNPAID"],
      default: null, // Admin decide karega approve karte waqt
    },
    // Only meaningful when fromDate and toDate are the same calendar day —
    // enforced in applyLeave, not here (keeps the schema itself permissive
    // for any legacy records).
    isHalfDay: { type: Boolean, default: false },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    reviewNote: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("LeaveRequest", leaveRequestSchema);