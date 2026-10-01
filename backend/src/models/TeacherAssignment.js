const mongoose = require("mongoose");

const teacherAssignmentSchema = new mongoose.Schema(
  {
    // ======================================================
    // TEACHER
    // ======================================================

    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // ======================================================
    // SCHOOL
    // ======================================================

    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      default: null,
    },

    // SECTION IS OPTIONAL
    //
    // Some classes can have sections:
    // Class 10 -> A, B
    //
    // Some classes may have NO sections:
    // Class 12 -> section: null
    //
    section: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Section",
      default: null,
    },

    // ======================================================
    // ACADEMIC SESSION
    // ======================================================

    academicSession: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AcademicSession",
      required: true,
    },

    // ======================================================
    // COLLEGE
    // ======================================================

    program: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Program",
      default: null,
    },

    semester: {
      type: Number,
      default: null,
      min: 1,
    },

    // ======================================================
    // COMMON
    // ======================================================

    subject: {
      type: String,
      trim: true,
      default: "",
    },

    isClassTeacher: {
      type: Boolean,
      default: false,
    },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE"],
      default: "ACTIVE",
    },

    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// ======================================================
// VALIDATION
// ======================================================

// FIX: this hook used the legacy callback-style `function (next) {...}`
// middleware signature, which the installed Mongoose version (9.x) no
// longer supports (callback middleware was removed — hooks must be
// synchronous or return a Promise). `next` was undefined at runtime,
// so EVERY TeacherAssignment save threw "next is not a function"
// instead of succeeding or reporting a real validation error.
// Converted to the synchronous-throw style already used correctly
// elsewhere in this codebase (Class.js, StudentProfile.js).
teacherAssignmentSchema.pre("validate", function () {
  const hasClass = !!this.class;
  const hasSection = !!this.section;
  const hasProgram = !!this.program;

  const hasSemester =
    this.semester !== null &&
    this.semester !== undefined;

  // ====================================================
  // CLASS OR PROGRAM REQUIRED
  // ====================================================

  if (!hasClass && !hasProgram) {
    throw new Error("Assignment must have either class or program");
  }

  // ====================================================
  // CLASS AND PROGRAM CANNOT BOTH EXIST
  // ====================================================

  if (hasClass && hasProgram) {
    throw new Error("Assignment cannot have both class and program");
  }

  // ====================================================
  // SCHOOL ASSIGNMENT
  // ====================================================

  if (hasClass) {
    // --------------------------------------------------
    // SECTION IS OPTIONAL
    // --------------------------------------------------
    //
    // If class has sections:
    // section = sectionId
    //
    // If class has no sections:
    // section = null
    //
    // --------------------------------------------------

    // Academic session required
    if (!this.academicSession) {
      throw new Error("Academic session is required for school assignment");
    }

    // Program must not exist
    if (hasProgram) {
      throw new Error("School assignment cannot have program");
    }

    // Semester must not exist
    if (hasSemester) {
      throw new Error("Semester cannot be used for school assignment");
    }
  }

  // ====================================================
  // COLLEGE ASSIGNMENT
  // ====================================================

  if (hasProgram) {
    // Class must not exist
    if (hasClass) {
      throw new Error("College assignment cannot have class");
    }

    // Section must not exist
    if (hasSection) {
      throw new Error("Section cannot be used for college assignment");
    }

    // Academic session required
    if (!this.academicSession) {
      throw new Error("Academic session is required for college assignment");
    }

    // Semester required
    if (!hasSemester) {
      throw new Error("Semester is required for college assignment");
    }

    // Semester must be positive integer
    if (!Number.isInteger(this.semester) || this.semester < 1) {
      throw new Error("Semester must be a valid positive integer");
    }
  }

  // ====================================================
  // CLASS TEACHER
  // ====================================================

  // Class teacher only makes sense for school
  if (this.isClassTeacher && !hasClass) {
    throw new Error("isClassTeacher can only be used for school assignment");
  }
});

// ======================================================
// UNIQUE SCHOOL ASSIGNMENT
// ======================================================
//
// Prevent:
//
// Same teacher
// + same class
// + same section/null
// + same session
// + same subject
//
// from being assigned twice.
//
// IMPORTANT:
// This partial index only applies to school assignments.
//

teacherAssignmentSchema.index(
  {
    teacher: 1,
    class: 1,
    section: 1,
    academicSession: 1,
    subject: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      class: { $type: "objectId" },
    },
  }
);

// ======================================================
// UNIQUE COLLEGE ASSIGNMENT
// ======================================================

teacherAssignmentSchema.index(
  {
    teacher: 1,
    program: 1,
    semester: 1,
    academicSession: 1,
    subject: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      program: { $type: "objectId" },
    },
  }
);

// ======================================================
// ONE CLASS TEACHER
// ======================================================
//
// Same class + section + session
// can have only ONE class teacher.
//
// section can also be null for section-less classes.
//

teacherAssignmentSchema.index(
  {
    class: 1,
    section: 1,
    academicSession: 1,
    isClassTeacher: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      isClassTeacher: true,
      class: { $type: "objectId" },
    },
  }
);

// ======================================================
// SCHOOL FILTER
// ======================================================

teacherAssignmentSchema.index({
  class: 1,
  section: 1,
  academicSession: 1,
  status: 1,
});

// ======================================================
// COLLEGE FILTER
// ======================================================

teacherAssignmentSchema.index({
  program: 1,
  semester: 1,
  academicSession: 1,
  status: 1,
});

// ======================================================
// TEACHER + STATUS
// ======================================================

teacherAssignmentSchema.index({
  teacher: 1,
  status: 1,
});

// ======================================================
// MODEL
// ======================================================

module.exports =
  mongoose.models.TeacherAssignment ||
  mongoose.model(
    "TeacherAssignment",
    teacherAssignmentSchema
  );