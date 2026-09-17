const mongoose = require("mongoose");

const academicSessionSchema = new mongoose.Schema(
  {
    school: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      required: true,
    },

    code: {
      type: String,
      required: true,
      trim: true,
    },

    name: {
      type: String,
      trim: true,
    },

    displayName: {
      type: String,
      trim: true,
    },

    sessionType: {
      type: String,
      enum: [
        "ACADEMIC_YEAR",
        "SEMESTER",
        "TERM",
      ],
      default: "ACADEMIC_YEAR",
    },

    startDate: {
      type: Date,
      required: true,
    },

    endDate: {
      type: Date,
      required: true,
    },

    admissionOpenDate: {
      type: Date,
    },

    admissionCloseDate: {
      type: Date,
    },

    isActive: {
      type: Boolean,
      default: false,
    },

    isCurrent: {
      type: Boolean,
      default: false,
    },

    status: {
      type: String,
      enum: [
        "DRAFT",
        "ACTIVE",
        "CLOSED",
        "ARCHIVED",
      ],
      default: "DRAFT",
    },

    // Temporary backward compatibility
    academicYear: {
      type: String,
      trim: true,
    },

    totalWeeks: {
      type: Number,
    },

    holidays: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Holiday",
      },
    ],

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

// Same session code same school me duplicate nahi hoga
academicSessionSchema.index(
  {
    school: 1,
    code: 1,
  },
  {
    unique: true,
  }
);

// Queries fast karne ke liye
academicSessionSchema.index({
  school: 1,
  status: 1,
});

// FIX: pehle ye index plain (non-unique) tha — controller-level
// updateMany() se "sirf ek active" enforce hota tha, lekin do
// simultaneous activate requests (race condition) DB level pe rok
// nahi sakti thi. Architecture doc khud "school + isActive unique"
// promise karta tha jo actually implement nahi hua tha.
//
// Plain unique index isActive par nahi laga sakte, kyunki multiple
// sessions ka isActive:false hona normal hai (wo duplicate maana
// jaayega). Isliye PARTIAL unique index — sirf tab enforce hota hai
// jab isActive: true ho, matlab DB level pe guarantee milti hai ki
// ek school ke liye kabhi ek se zyada session active nahi ho sakta,
// chahe kitne bhi concurrent requests aayein.
academicSessionSchema.index(
  {
    school: 1,
    isActive: 1,
  },
  {
    unique: true,
    partialFilterExpression: { isActive: true },
  }
);

module.exports = mongoose.model(
  "AcademicSession",
  academicSessionSchema
);