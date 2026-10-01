const mongoose = require("mongoose");

const DOCUMENT_TYPES = [
  "BIRTH_CERTIFICATE",
  "TRANSFER_CERTIFICATE",
  "MARKSHEET",
  "CASTE_CERTIFICATE",
  "MEDICAL_CERTIFICATE",
  "OTHER",
];

const documentSchema = new mongoose.Schema(
  {
    type: { type: String, enum: DOCUMENT_TYPES, default: "OTHER" },
    label: { type: String, trim: true, default: "", maxlength: 100 },
    url: { type: String, required: true, trim: true },
    publicId: {
      type: String,
      default: "",
      trim: true,
    },
    originalName: { type: String, default: "", trim: true },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

documentSchema.pre("validate", function () {
  if (this.type === "OTHER" && (!this.label || !this.label.trim())) {
    throw new Error("Label is required when document type is OTHER");
  }
});

const PINCODE_REGEX = /^[1-9][0-9]{5}$/;
const AADHAR_REGEX = /^\d{12}$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

const studentProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },

    // decides class vs program flow
    institutionType: {
      type: String,
      enum: ["SCHOOL", "COLLEGE"],
      required: true,
      default: "SCHOOL",
      index: true,
    },

    // SCHOOL — "home"/current class. The authoritative, per-session
    // record of class + section + roll number now lives on
    // StudentEnrollment; this is a denormalized pointer kept here so
    // list/filter screens don't need a join for the common case. Keep
    // it in sync whenever a student's active enrollment changes class
    // (promotion/transfer) — see note at the bottom of this file.
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      default: null,
      index: true,
    },
      section: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Section",
      default: null,
      index: true,
    },

    // COLLEGE
    program: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Program",
      default: null,
      index: true,
    },
    currentSemester: { type: Number, default: null, min: 1 },

    // Direct pointer to the student's current/most-recent
    // StudentEnrollment — the single place to read "current enrollment
    // number", "current session", etc. from the profile without a
    // separate lookup. Kept in sync by enrollmentSyncService any time an
    // enrollment is created, transferred, or has its status changed
    // (including promotion). null for a student who has never been
    // enrolled through the Enrollment flow yet.
    currentEnrollment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StudentEnrollment",
      default: null,
      index: true,
    },

    rollNumber: { type: String, required: true, trim: true },

    // NOTE: academicYear used to live here as a plain string, in
    // parallel with StudentEnrollment.academicSession (a proper ref
    // to AcademicSession). That was two sources of truth for "which
    // session is this student in" that could drift apart, and the
    // uniqueness index built on it (academicYear + class + rollNumber)
    // was also weaker than Enrollment's own index — it didn't even
    // account for section, so two students in different sections of
    // the same class could collide on roll number under the old
    // index while Enrollment's index would have allowed it correctly.
    // academicSession/academicYear tracking now lives ONLY on
    // StudentEnrollment.

    address: {
      street: { type: String, default: "", trim: true },
      city: { type: String, default: "", trim: true },
      state: { type: String, default: "", trim: true },
      pincode: {
        type: String,
        default: "",
        trim: true,
        validate: {
          validator: (v) => !v || PINCODE_REGEX.test(v),
          message: "Pincode must be a valid 6-digit Indian pincode",
        },
      },
    },

    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

    dateOfBirth: {
      type: Date,
      default: null,
      validate: {
        validator: (v) => !v || v < new Date(),
        message: "Date of birth cannot be in the future",
      },
    },

    status: {
      type: String,
      enum: ["ACTIVE", "LEFT", "GRADUATED"],
      default: "ACTIVE",
      index: true,
    },
    profileStatus: {
      type: String,
      enum: ["PENDING", "SUBMITTED", "VERIFIED", "REJECTED"],
      default: "PENDING",
      index: true,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },

    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    rejectionReason: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },
    leftReason: { type: String, default: "", trim: true, maxlength: 300 },
    leftDate: { type: Date, default: null },

    bloodGroup: {
      type: String,
      enum: ["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
      default: "",
    },
    profilePhoto: { type: String, default: "", trim: true },
    profilePhotoPublicId: { type: String, default: "", trim: true },
    bio: { type: String, default: "", trim: true, maxlength: 300 },

    phone: {
      type: String,
      default: "",
      trim: true,
      validate: {
        validator: (v) => !v || PHONE_REGEX.test(v),
        message: "Phone must be a valid 10-digit Indian mobile number",
      },
    },

    emergencyContact: {
      name: { type: String, default: "", trim: true },
      phone: {
        type: String,
        default: "",
        trim: true,
        validate: {
          validator: (v) => !v || PHONE_REGEX.test(v),
          message:
            "Emergency contact phone must be a valid 10-digit Indian mobile number",
        },
      },
      relation: { type: String, default: "", trim: true },
    },

    admissionNumber: { type: String, default: "", trim: true },
    admissionDate: { type: Date, default: null },
    previousSchool: { type: String, default: "", trim: true },
    house: { type: String, default: "", trim: true },

    transportMode: {
      type: String,
      enum: ["", "SCHOOL_BUS", "SELF", "WALKING"],
      default: "",
    },
    busRoute: { type: String, default: "", trim: true },

    medicalConditions: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },

    aadharNumber: {
      type: String,
      default: "",
      trim: true,
      validate: {
        validator: (v) => !v || AADHAR_REGEX.test(v),
        message: "Aadhar number must be exactly 12 digits",
      },
    },
    aadharFrontUrl: { type: String, default: "", trim: true },
    aadharFrontPublicId: { type: String, default: "", trim: true },

    aadharBackUrl: { type: String, default: "", trim: true },
    aadharBackPublicId: { type: String, default: "", trim: true },
    documents: { type: [documentSchema], default: [] },

    panNumber: {
      type: String,
      default: "",
      trim: true,
      uppercase: true,
      validate: {
        validator: (v) => !v || PAN_REGEX.test(v),
        message: "Invalid PAN number",
      },
    },
    udiseCode: { type: String, default: "", trim: true },

    fatherName: { type: String, default: "", trim: true },
    motherName: { type: String, default: "", trim: true },
    guardianOccupation: { type: String, default: "", trim: true },

    category: {
      type: String,
      enum: ["", "GENERAL", "OBC", "SC", "ST", "EWS"],
      default: "",
    },
    religion: { type: String, default: "", trim: true },
    nationality: { type: String, default: "Indian", trim: true },
  },
  { timestamps: true },
);

// institutionType ke hisaab se class/program required karta hai
studentProfileSchema.pre("validate", function () {
  if (this.institutionType === "SCHOOL" && !this.class) {
    throw new Error("Class is required for a school student");
  }

  if (
    this.institutionType === "COLLEGE" &&
    (!this.program || !this.currentSemester)
  ) {
    throw new Error(
      "Program and currentSemester are required for a college student",
    );
  }
});

// NOTE: the old academicYear-scoped unique indexes
// ({academicYear, class, rollNumber} and {academicYear, program,
// rollNumber}) are gone along with the field. Roll-number uniqueness
// is now enforced where it actually belongs — on StudentEnrollment,
// scoped by academicSession + class + section (or academicSession +
// program + currentSemester for college). These two remaining
// indexes are plain (non-unique) and only exist to speed up the
// class/program list & filter queries in studentController.js.
studentProfileSchema.index({ class: 1, status: 1, rollNumber: 1 });
studentProfileSchema.index({ program: 1, currentSemester: 1, status: 1 });

// admissionNumber is the student's permanent identifier — unique once
// set. Partial index (only real non-empty strings) verified safe
// against existing data before adding: no duplicate non-empty
// admissionNumber values exist in production as of this change.
studentProfileSchema.index(
  { admissionNumber: 1 },
  {
    unique: true,
    // MongoDB partial index filters only support a limited operator
    // set — $ne is NOT one of them (it expands to an unsupported
    // $not). $gt: "" is the supported equivalent of "non-empty string".
    partialFilterExpression: { admissionNumber: { $type: "string", $gt: "" } },
  }
);

studentProfileSchema.statics.SELF_EDITABLE_FIELDS = [
  "dateOfBirth",
  "phone",
  "address",
  "bloodGroup",
  "profilePhoto",
  "bio",
  "emergencyContact",
  "previousSchool",
  "transportMode",
  "busRoute",
  "medicalConditions",
  "aadharNumber",
  "panNumber",
  "udiseCode",
  "fatherName",
  "motherName",
  "guardianOccupation",
  "category",
  "religion",
  "nationality",
];

studentProfileSchema.statics.ADMIN_ONLY_FIELDS = [
  "class",
  "program",
  "currentSemester",
  "rollNumber",
  "status",
  "leftReason",
  "leftDate",
  "dateOfBirth",
  "admissionNumber",
  "admissionDate",
  "previousSchool",
  "house", // FIX — was missing, so admins could set it at creation
           // but never edit it afterwards
  "parent",
  "phone",
  "address",
  "emergencyContact",
  "aadharNumber",
  "panNumber",
  "udiseCode",
  "fatherName",
  "motherName",
  "guardianOccupation",
  "category",
  "religion",
  "nationality",
  "transportMode",
  "busRoute",
  "medicalConditions",
  "bloodGroup",
  "bio",
  // "academicYear" removed — field no longer exists on this schema
];

studentProfileSchema.statics.DOCUMENT_TYPES = DOCUMENT_TYPES;

module.exports =
  mongoose.models.StudentProfile ||
  mongoose.model("StudentProfile", studentProfileSchema);