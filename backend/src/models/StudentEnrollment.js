const mongoose = require("mongoose");

const studentEnrollmentSchema =
  new mongoose.Schema(
    {
      student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },

      academicSession: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "AcademicSession",
        required: true,
      },

      // SCHOOL — required only when institutionType is SCHOOL.
      // FIX: this used to be `required: true` unconditionally, which
      // made it impossible to ever save a COLLEGE enrollment even
      // though program/currentSemester/institutionType clearly exist
      // on this schema to support that case. See the pre("validate")
      // hook below for the actual enforcement.
      class: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Class",
        default: null,
      },

      // section is optional even for SCHOOL — a class may or may not
      // have sections (Class.hasSections)
      section: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Section",
        default: null,
      },

      rollNumber: {
        type: String,
        required: true,
        trim: true,
      },

      admissionNumber: {
        type: String,
        trim: true,
      },

      enrollmentType: {
        type: String,
        enum: [
          "FRESH_ADMISSION",
          "PROMOTION",
          "TRANSFER",
        ],
        default: "FRESH_ADMISSION",
      },

      admissionDate: {
        type: Date,
      },

      status: {
        type: String,
        enum: [
          "ACTIVE",
          "LEFT",
          "GRADUATED",
          "TRANSFERRED",
        ],
        default: "ACTIVE",
      },

      statusChangeDate: {
        type: Date,
      },

      statusChangeReason: {
        type: String,
        trim: true,
      },

      institutionType: {
        type: String,
        enum: [
          "SCHOOL",
          "COLLEGE",
        ],
        default: "SCHOOL",
      },

      // COLLEGE
      currentSemester: {
        type: Number,
        default: null,
        min: 1,
      },

      program: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Program",
        default: null,
      },

      academicPerformance: {
        gpa: Number,
        rank: Number,
        scholarshipEligible: Boolean,
      },

      documents: [
        {
          name: String,
          url: String,
          type: String,
        },
      ],

      notes: {
        type: String,
        trim: true,
      },

      verifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },

      verifiedAt: {
        type: Date,
      },

      createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    },
    {
      timestamps: true,
    }
  );

// ======================================================
// VALIDATION — mirrors TeacherAssignment's class-xor-program rule
// ======================================================

studentEnrollmentSchema.pre("validate", function (next) {
  const hasClass = !!this.class;
  const hasProgram = !!this.program;

  if (!hasClass && !hasProgram) {
    return next(
      new Error("Enrollment must have either class or program")
    );
  }

  if (hasClass && hasProgram) {
    return next(
      new Error("Enrollment cannot have both class and program")
    );
  }

  if (hasProgram && this.section) {
    return next(
      new Error("section cannot be used for a college (program) enrollment")
    );
  }

  if (
    hasProgram &&
    (this.currentSemester === null || this.currentSemester === undefined)
  ) {
    return next(
      new Error("currentSemester is required for a college (program) enrollment")
    );
  }

  if (
    hasClass &&
    this.currentSemester !== null &&
    this.currentSemester !== undefined
  ) {
    return next(
      new Error("currentSemester cannot be used for a school (class) enrollment")
    );
  }

  next();
});

// One student = one enrollment per academic session
studentEnrollmentSchema.index(
  {
    student: 1,
    academicSession: 1,
  },
  {
    unique: true,
  }
);

// Class-section-session students (SCHOOL)
studentEnrollmentSchema.index({
  academicSession: 1,
  class: 1,
  section: 1,
});

// Program-semester-session students (COLLEGE)
studentEnrollmentSchema.index({
  academicSession: 1,
  program: 1,
  currentSemester: 1,
});

// Roll number uniqueness — SCHOOL enrollments
// (scoped by class + section, so two students in different sections
// of the same class can share a roll number, but not two in the same
// section)
studentEnrollmentSchema.index(
  {
    academicSession: 1,
    class: 1,
    section: 1,
    rollNumber: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      class: { $type: "objectId" },
    },
  }
);

// Roll number uniqueness — COLLEGE enrollments
// FIX: this case didn't exist before (class was mandatory, so no
// college enrollment could ever be created/indexed this way).
studentEnrollmentSchema.index(
  {
    academicSession: 1,
    program: 1,
    currentSemester: 1,
    rollNumber: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      program: { $type: "objectId" },
    },
  }
);

studentEnrollmentSchema.index({
  student: 1,
  status: 1,
});

module.exports =
  mongoose.model(
    "StudentEnrollment",
    studentEnrollmentSchema
  );