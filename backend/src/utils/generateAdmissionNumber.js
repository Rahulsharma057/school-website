const StudentProfile = require("../models/StudentProfile");

// ======================================================
// generateAdmissionNumber
//
// Auto-generates the next admission/enrollment number when the admin
// doesn't type one in at student-creation time. Scoped across all
// students (admission numbers don't reset per class/session) — same
// "find the highest existing numeric value, +1" approach
// generateRollNumber already uses, so both stay consistent.
//
// `session` optional — pass it when calling inside a transaction.
// ======================================================

async function generateAdmissionNumber(session = null) {
  let find = StudentProfile.find({ admissionNumber: { $exists: true, $ne: "" } })
    .select("admissionNumber")
    .lean();

  if (session) {
    find = find.session(session);
  }

  const existing = await find;

  let maxNumber = 0;

  for (const entry of existing) {
    const numeric = parseInt(String(entry.admissionNumber).replace(/\D/g, ""), 10);

    if (!Number.isNaN(numeric) && numeric > maxNumber) {
      maxNumber = numeric;
    }
  }

  return String(maxNumber + 1).padStart(4, "0");
}

module.exports = generateAdmissionNumber;
