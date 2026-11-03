const mongoose = require("mongoose");

const holidaySchema = new mongoose.Schema(
  {
    // Optional for backward compatibility with the 2 holidays that
    // already existed before this field was added (single-tenant app,
    // so there's only ever one School anyway) — new holidays get it
    // auto-attached by the controller.
    school: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      default: null,
      index: true,
    },

    // Optional — ties a holiday to a specific academic session so a
    // holiday calendar can genuinely differ session to session. Not
    // required: a holiday is still meaningful without one (e.g. a
    // national holiday set up before any session exists yet).
    academicSession: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AcademicSession",
      default: null,
      index: true,
    },

    title: { type: String, required: true, trim: true }, // e.g. "Diwali"

    date: { type: Date, required: true },

    // Optional — set for a multi-day holiday (e.g. Diwali break).
    // null/undefined means a single-day holiday on `date`.
    endDate: { type: Date, default: null },

    type: {
      type: String,
      enum: ["NATIONAL", "SCHOOL", "FESTIVAL", "OTHER"],
      default: "SCHOOL",
    },

    description: { type: String, default: "", trim: true, maxlength: 500 },

    isActive: { type: Boolean, default: true },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

holidaySchema.pre("validate", function () {
  if (this.endDate && this.endDate < this.date) {
    throw new Error("endDate cannot be before date");
  }
});

// A given school can't have two holiday entries starting on the same
// date (overlapping multi-day ranges are still checked at the
// controller level, since Mongo indexes can't express "no range
// overlap" on their own).
holidaySchema.index({ school: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("Holiday", holidaySchema);
