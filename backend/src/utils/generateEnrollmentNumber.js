const StudentEnrollment = require("../models/StudentEnrollment");
const AcademicSession = require("../models/AcademicSession");

// ======================================================
// generateEnrollmentNumber
//
// Session-specific canonical enrollment number — distinct from
// admissionNumber (the student's permanent identifier). Format:
//
//   ENR/<academicSession.code>/00001
//   ENR/<academicSession.code>/00002
//
// Scoped to the academic session: the prefix embeds the session's own
// code, so numbers never collide across sessions even though each
// session's sequence starts back at 00001. Same "find the highest
// existing numeric suffix, +1" approach generateRollNumber and
// generateAdmissionNumber already use, so all three stay consistent.
//
// `session` optional — pass it when calling inside a transaction.
// ======================================================

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function generateEnrollmentNumber(academicSessionId, session = null) {
  if (!academicSessionId) {
    throw new Error("generateEnrollmentNumber requires an academicSessionId");
  }

  let sessionQuery = AcademicSession.findById(academicSessionId).select("code academicYear");

  if (session) {
    sessionQuery = sessionQuery.session(session);
  }

  const academicSession = await sessionQuery;

  if (!academicSession) {
    throw new Error("generateEnrollmentNumber: academic session not found");
  }

  const sessionLabel = academicSession.code || academicSession.academicYear || "SESSION";
  const prefix = `ENR/${sessionLabel}/`;

  let find = StudentEnrollment.find({
    enrollmentNumber: { $regex: `^${escapeRegex(prefix)}` },
  })
    .select("enrollmentNumber")
    .lean();

  if (session) {
    find = find.session(session);
  }

  const existing = await find;

  let maxNumber = 0;

  for (const entry of existing) {
    const suffix = String(entry.enrollmentNumber).slice(prefix.length);
    const numeric = parseInt(suffix.replace(/\D/g, ""), 10);

    if (!Number.isNaN(numeric) && numeric > maxNumber) {
      maxNumber = numeric;
    }
  }

  return `${prefix}${String(maxNumber + 1).padStart(5, "0")}`;
}

module.exports = generateEnrollmentNumber;
