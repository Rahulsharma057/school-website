const mongoose = require("mongoose");

const installmentSchema = new mongoose.Schema(
  {
    installmentNo: { type: Number, required: true },
    dueDate: { type: Date, default: null },
    amount: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ["PENDING", "PARTIAL", "PAID", "OVERDUE"],
      default: "PENDING",
    },
  },
  { _id: false },
);

const studentFeeComponentSchema = new mongoose.Schema(
  {
    componentId: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, default: "OTHER" },
    paymentType: { type: String, enum: ["ONE_TIME", "INSTALLMENT"], required: true },
    totalAmount: { type: Number, required: true, min: 0 }, // per-student — can differ from structure (discount/customization)
    waived: { type: Boolean, default: false }, // admin ne is student ke liye maaf kar di
    isCustom: { type: Boolean, default: false }, // structure me nahi thi, is student ke liye alag se add hui
    installments: [installmentSchema],
  },
  { _id: false },
);

const studentFeeSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "StudentProfile", required: true },

    // Single-tenant — auto-attached by the controller.
    school: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true },

    // FIX: this is the core fix this record used to lack — a StudentFee
    // was only ever tied to StudentProfile (permanent identity) + a
    // free-text academicYear string, never to a specific
    // StudentEnrollment. Since a student can have several historical
    // enrollments, there was no way to tell "this fee belongs to WHICH
    // year's enrollment" from the data itself — only from the
    // coincidence of StudentProfile.class currently matching. After a
    // promotion, profile.class moves on to the new class, silently
    // orphaning that guess for every OLDER fee record. `enrollment` is
    // the real, permanent link.
    enrollment: { type: mongoose.Schema.Types.ObjectId, ref: "StudentEnrollment", required: true },
    academicSession: { type: mongoose.Schema.Types.ObjectId, ref: "AcademicSession", required: true },

    class: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true },
    // FIX: no section at all previously — a fee generated for a
    // section-specific structure had no record of which section the
    // student was actually in when it was generated.
    section: { type: mongoose.Schema.Types.ObjectId, ref: "Section", default: null },

    feeStructure: { type: mongoose.Schema.Types.ObjectId, ref: "FeeStructure", required: true },

    // A class-wide structure (section=null) and a section-specific structure
    // can both legitimately target the same student+session (see
    // FeeStructure's unique index note). Rather than creating a second
    // StudentFee doc per student per session — which every consumer of this
    // model (collect-fee screen, fee detail page, getMyFee, dashboard, due
    // list) assumes doesn't happen — a second applicable structure's
    // components are merged into this same document, and its id recorded
    // here so it isn't merged in twice.
    additionalStructures: [{ type: mongoose.Schema.Types.ObjectId, ref: "FeeStructure" }],

    // Denormalized display label — see FeeStructure.js for the same note.
    academicYear: { type: String, required: true },
    components: [studentFeeComponentSchema],

    totalAmount: { type: Number, default: 0 },
    totalPaid: { type: Number, default: 0 },
    totalDue: { type: Number, default: 0 },
    status: { type: String, enum: ["PENDING", "PARTIAL", "PAID"], default: "PENDING" },
  },
  { timestamps: true },
);

// FIX: was {student, academicYear} (a free-text string). Scoping by the
// real academicSession reference instead means this can never silently
// diverge from StudentEnrollment's own {student, academicSession}
// uniqueness — one fee record per student per actual session.
studentFeeSchema.index({ student: 1, academicSession: 1 }, { unique: true });

// Recompute totals + per-component/installment status whenever this doc is saved.
studentFeeSchema.methods.recomputeTotals = function () {
  const now = new Date();
  let totalAmount = 0;
  let totalPaid = 0;

  for (const comp of this.components) {
    if (comp.waived) continue;

    for (const inst of comp.installments) {
      totalAmount += inst.amount;
      totalPaid += inst.paidAmount;

      if (inst.paidAmount >= inst.amount) {
        inst.status = "PAID";
      } else if (inst.paidAmount > 0) {
        inst.status = "PARTIAL";
      } else if (inst.dueDate && inst.dueDate < now) {
        inst.status = "OVERDUE";
      } else {
        inst.status = "PENDING";
      }
    }
  }

  this.totalAmount = Math.round(totalAmount * 100) / 100;
  this.totalPaid = Math.round(totalPaid * 100) / 100;
  this.totalDue = Math.round((totalAmount - totalPaid) * 100) / 100;

  this.status = this.totalDue <= 0 ? "PAID" : this.totalPaid > 0 ? "PARTIAL" : "PENDING";
};

module.exports = mongoose.model("StudentFee", studentFeeSchema);
