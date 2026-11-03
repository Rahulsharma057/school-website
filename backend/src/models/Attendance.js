const mongoose = require("mongoose");

const attendanceRecordSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Resolved and stamped automatically by the controller from the
    // student's active StudentEnrollment at the time attendance is
    // marked — never derived from the student's CURRENT enrollment
    // later, so a promotion afterward can never retroactively change
    // which enrollment a historical attendance record belongs to.
    // Optional (older records won't have it).
    enrollment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StudentEnrollment",
      default: null,
    },
    status: {
      type: String,
      enum: ["PRESENT", "ABSENT", "LEAVE", "HALF_DAY"],
      required: true,
    },
  },
  { _id: false }
);

const attendanceSchema = new mongoose.Schema(
  {
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      required: true,
    },
    // Optional — auto-resolved by the controller (the class's school,
    // and whichever AcademicSession is active when attendance is
    // marked). Not required so existing documents remain valid.
    school: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      default: null,
    },
    academicSession: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AcademicSession",
      default: null,
      index: true,
    },
    section: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Section",
      default: null,
    },
    date: {
      type: Date,
      required: true,
    },
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    records: [attendanceRecordSchema], // saare students ek hi document mein
  },
  { timestamps: true }
);

// FIX: was {class, date} only — so two sections of the same class could
// never each have their own attendance doc for the same day; the
// second section's teacher saving would either collide with the first
// section's doc or get wrongly told "already marked for this date"
// when their OWN section's roster hadn't been touched yet. section is
// now part of the uniqueness: a class without sections always stores
// section: null, so {class, null, date} still collides correctly (one
// doc per day); a sectioned class gets one doc per {class, section, date}.
attendanceSchema.index({ class: 1, section: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("Attendance", attendanceSchema);
