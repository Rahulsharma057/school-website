const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true },
    date: { type: Date, default: Date.now },
    note: { type: String, default: "" },
    paidBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { _id: false }
);

const monthlySalarySchema = new mongoose.Schema(
  {
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    month: { type: Number, required: true }, // 1-12
    year: { type: Number, required: true },

    basicSalary: { type: Number, required: true }, // us mahine ki structure snapshot
    workingDays: { type: Number, required: true },
    presentDays: { type: Number, required: true },
    absentDays: { type: Number, required: true },
    leaveDays: { type: Number, required: true },

    // FIX: these were already being computed and assigned in
    // generateMonthlySalary()/addAdjustment() but were never declared
    // on this schema, so Mongoose silently dropped them on save —
    // halfDays/paidLeaveDays/unpaidLeaveDays never persisted, and
    // worse, netSalary/totalDeductions/totalBonus being undefined made
    // `salary.totalDeductions += amount` evaluate to NaN every time an
    // adjustment was added, corrupting dueAmount (a real field) with
    // NaN. Declaring them here is what actually fixes that — the
    // calculation logic itself was already correct.
    halfDays: { type: Number, default: 0 },
    paidLeaveDays: { type: Number, default: 0 },
    unpaidLeaveDays: { type: Number, default: 0 },

    // Holiday days within the salary month — tracked separately so the
    // payroll snapshot can show it (holidays are excluded from
    // workingDays entirely, so they never affect calculatedSalary).
    holidayDays: { type: Number, default: 0 },

    // Weekly-off days within the salary month (e.g. Sundays) — was being
    // computed at generate time but never saved, so it disappeared the
    // next time this record was fetched (history/slip). Same treatment
    // as holidayDays: display-only, already excluded from workingDays.
    weekendDays: { type: Number, default: 0 },

    calculatedSalary: { type: Number, required: true }, // base, before adjustments
    totalDeductions: { type: Number, default: 0 },
    totalBonus: { type: Number, default: 0 },
    netSalary: { type: Number, required: true }, // calculatedSalary - totalDeductions + totalBonus

    payments: [paymentSchema],
    paidAmount: { type: Number, default: 0 },
    dueAmount: { type: Number, default: 0 },

    status: {
      type: String,
      enum: ["PENDING", "PARTIAL", "PAID"],
      default: "PENDING",
    },

    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

// ek teacher ki ek mahine ki sirf ek hi salary entry
monthlySalarySchema.index({ teacher: 1, month: 1, year: 1 }, { unique: true });

module.exports = mongoose.model("MonthlySalary", monthlySalarySchema);
