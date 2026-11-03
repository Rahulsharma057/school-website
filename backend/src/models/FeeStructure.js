const mongoose = require("mongoose");
const { randomUUID } = require("crypto");

const FEE_CATEGORIES = [
  "TUITION", "EXAM", "REGISTRATION", "UNIFORM", "TRANSPORT",
  "LIBRARY", "LAB", "SPORTS", "ADMISSION", "OTHER",
];

const feeComponentSchema = new mongoose.Schema(
  {
    id: { type: String, default: () => randomUUID() },
    name: { type: String, required: true, trim: true }, // "Tuition Fee", "Exam Fee", "Dress Fee"
    category: { type: String, enum: FEE_CATEGORIES, default: "OTHER" },
    paymentType: { type: String, enum: ["ONE_TIME", "INSTALLMENT"], required: true },
    amount: { type: Number, required: true, min: 0 }, // total amount for the full academic year
    installmentCount: { type: Number, default: 1, min: 1 }, // only meaningful when paymentType = INSTALLMENT
    mandatory: { type: Boolean, default: true }, // false = admin can waive per student
  },
  { _id: false },
);

const feeStructureSchema = new mongoose.Schema(
  {
    // Single-tenant app — auto-attached by the controller, same pattern
    // used for Class/Program/AcademicSession.
    school: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true },

    // FIX: this used to be the only "which year" reference, a free-text
    // string with no FK to a real AcademicSession — a fee for "2026-27"
    // had no actual link to the AcademicSession a student's enrollment
    // points at, so nothing could verify the two ever agreed.
    academicSession: { type: mongoose.Schema.Types.ObjectId, ref: "AcademicSession", required: true },

    class: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true },

    // FIX: no concept of "this fee only applies to one section" existed
    // at all — a Class 5 fee was always implicitly a whole-class fee,
    // every section included, with no way to scope it narrower.
    // null/undefined = applies to the whole class (all sections).
    section: { type: mongoose.Schema.Types.ObjectId, ref: "Section", default: null },

    // Kept as a denormalized display label (auto-derived from
    // academicSession.code/academicYear by the controller) — existing
    // list/filter code that reads a plain year string still works,
    // but it is no longer what anything matches against.
    academicYear: { type: String, required: true, trim: true }, // "2026-27"

    components: {
      type: [feeComponentSchema],
      validate: (arr) => Array.isArray(arr) && arr.length > 0,
    },
    status: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

// FIX: was {class, academicYear} — allowed only one structure per class
// per year TOTAL, which is exactly why a section-specific fee could
// never coexist with a class-wide one, and said nothing about school
// isolation. null/missing `section` (class-wide) is a distinct value
// from any real Section id, so a class-wide fee and a per-section fee
// for the same class+session can coexist, but two structures with the
// IDENTICAL scope cannot.
feeStructureSchema.index(
  { school: 1, academicSession: 1, class: 1, section: 1 },
  { unique: true },
);

module.exports = mongoose.model("FeeStructure", feeStructureSchema);
module.exports.FEE_CATEGORIES = FEE_CATEGORIES;
