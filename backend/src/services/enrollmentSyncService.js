const StudentProfile = require("../models/StudentProfile");

// ======================================================
// ENROLLMENT -> PROFILE STATUS MAP
// TRANSFERRED sirf class/section badalne ka signal hai, student
// abhi bhi active hai — profile.status "ACTIVE" hi rahega.
// ======================================================

const ENROLLMENT_TO_PROFILE_STATUS = {
  ACTIVE: "ACTIVE",
  LEFT: "LEFT",
  GRADUATED: "GRADUATED",
  TRANSFERRED: "ACTIVE",
};

// ======================================================
// syncProfileFromEnrollment
//
// StudentEnrollment authoritative source hai class/section/program/
// rollNumber/status ke liye. Ye function StudentProfile ko us truth
// ke hisaab se update karta hai — taaki dono kabhi out of sync na hon.
//
// Har jagah call hona chahiye jahan enrollment ka class/section/
// program/rollNumber/status badalta hai:
// - createEnrollment (naya enrollment banne ke turant baad)
// - transferStudent
// - updateEnrollmentStatus
// - bulkPromote (academicController)
// ======================================================

async function syncProfileFromEnrollment(enrollment, { session } = {}) {
  if (!enrollment) return null;

  const update = {
    rollNumber: enrollment.rollNumber,
    // Every call site here represents "this is this student's
    // current/most-recent enrollment" — createEnrollment, transfer,
    // status change, and promotion all point currentEnrollment at
    // whichever enrollment they just touched.
    currentEnrollment: enrollment._id,
  };

  if (enrollment.class) {
    update.class = enrollment.class;
    update.section = enrollment.section || null;
    update.program = null;
    update.currentSemester = null;
    update.institutionType = "SCHOOL";
  } else if (enrollment.program) {
    update.program = enrollment.program;
    update.currentSemester = enrollment.currentSemester;
    update.class = null;
    update.section = null;
    update.institutionType = "COLLEGE";
  }

  const mappedStatus = ENROLLMENT_TO_PROFILE_STATUS[enrollment.status];

  if (mappedStatus) {
    update.status = mappedStatus;

    if (mappedStatus === "LEFT" && enrollment.statusChangeDate) {
      update.leftDate = enrollment.statusChangeDate;
      update.leftReason = enrollment.statusChangeReason || "";
    }

    if (mappedStatus === "ACTIVE") {
      update.leftDate = null;
      update.leftReason = "";
    }
  }

  return StudentProfile.findOneAndUpdate(
    { user: enrollment.student },
    { $set: update },
    { new: true, session },
  );
}

module.exports = { syncProfileFromEnrollment };