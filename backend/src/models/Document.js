const mongoose = require("mongoose");

// ======================================================
// SHARED DOCUMENT COLLECTION
//
// WHY THIS EXISTS (perf):
// Documents used to live as an embedded array directly on
// StudentProfile (`documents: [documentSchema]`). At small scale that's
// fine, but it causes two real problems as data grows:
//
//   1. Every list-view query for students had to either load and then
//      strip the documents array, or maintain a parallel "safe select"
//      string by hand — and the array still bloats the profile document
//      on disk even when nobody asked for it.
//   2. Every document upload/delete required loading and re-saving the
//      *entire* StudentProfile document (address, emergencyContact,
//      identity fields, everything) just to push/pull one array entry —
//      unnecessary write amplification and lock contention under
//      concurrent uploads for the same student.
//
// Moving documents into their own collection means:
//   - StudentProfile stays small and fast to list/scan.
//   - Uploading/deleting a document is a single small write against
//     this collection only.
//   - `Document.find({ owner, ownerType })` is index-backed and scales
//     independently of how many students exist.
//
// `ownerType` lets this same collection serve both students and
// teachers (teacher docs can migrate here later without a new model).
// ======================================================

const DOCUMENT_TYPES = [
  "BIRTH_CERTIFICATE",
  "TRANSFER_CERTIFICATE",
  "MARKSHEET",
  "CASTE_CERTIFICATE",
  "MEDICAL_CERTIFICATE",
  "AADHAR",
  "PAN",
  "RESUME",
  "DEGREE_CERTIFICATE",
  "EXPERIENCE_CERTIFICATE",
  "OFFER_LETTER",
  "JOINING_LETTER",
  "APPOINTMENT_LETTER",
  "OTHER",
];

const documentSchema = new mongoose.Schema(
  {
    // Who this document belongs to (the StudentProfile/TeacherProfile
    // owner's `user` id — NOT the profile _id — so a single lookup by
    // req.user._id works without an extra profile fetch).
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    ownerType: {
      type: String,
      enum: ["STUDENT", "TEACHER"],
      required: true,
      index: true,
    },

    type: {
      type: String,
      enum: DOCUMENT_TYPES,
      default: "OTHER",
    },

    label: {
      type: String,
      trim: true,
      default: "",
      maxlength: 150,
    },

    url: {
      type: String,
      required: true,
      trim: true,
    },

    publicId: {
      type: String,
      default: "",
      trim: true,
    },

    originalName: {
      type: String,
      default: "",
      trim: true,
    },

    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: { createdAt: "uploadedAt", updatedAt: false },
  },
);

documentSchema.pre("validate", function () {
  if (this.type === "OTHER" && (!this.label || !this.label.trim())) {
    throw new Error("Label is required when document type is OTHER");
  }
});

// FIX (bug): the old embedded-array version had no way to efficiently
// query "does student X have document type Y" without loading the whole
// profile. This compound index makes both the per-owner document list
// (profile detail view) AND "who is missing document type Y" reports
// (getStudentsWithMissingDocument) fast, since both filter by
// owner/ownerType/type.
documentSchema.index({ owner: 1, ownerType: 1, type: 1 });
documentSchema.index({ ownerType: 1, type: 1 });

documentSchema.statics.DOCUMENT_TYPES = DOCUMENT_TYPES;

module.exports =
  mongoose.models.Document || mongoose.model("Document", documentSchema);
