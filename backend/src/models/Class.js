const mongoose = require("mongoose");

const classSchema = new mongoose.Schema(
  {
    // ======================================================
    // SCHOOL
    // ======================================================

    school: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      required: true,
      index: true,
    },

    // ======================================================
    // CLASS NAME
    // ======================================================

    className: {
      type: String,
      required: true,
      trim: true,
    },

    // ======================================================
    // CLASS TEACHER
    // ======================================================

    classTeacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // ======================================================
    // HAS SECTIONS
    // ======================================================

    hasSections: {
      type: Boolean,
      default: false,
    },

    // ======================================================
    // SECTIONS
    // ======================================================

    sections: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Section",
      },
    ],

    // ======================================================
    // STATUS
    // ======================================================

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

// ======================================================
// UNIQUE CLASS PER SCHOOL
// ======================================================

classSchema.index(
  {
    school: 1,
    className: 1,
  },
  {
    unique: true,
  }
);

// ======================================================
// VALIDATION
// ======================================================
//
// hasSections = false
//     => sections must be empty
//
// hasSections = true
//     => sections can contain Section IDs
//
// ======================================================

classSchema.pre("validate", function () {
  const hasSections = Boolean(this.hasSections);

  const sectionCount = Array.isArray(this.sections)
    ? this.sections.length
    : 0;

  // Class without sections cannot contain section records
  if (!hasSections && sectionCount > 0) {
    throw new Error(
      "A class without sections cannot have section records"
    );
  }
});

module.exports =
  mongoose.models.Class ||
  mongoose.model("Class", classSchema);