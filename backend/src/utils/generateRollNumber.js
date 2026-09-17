const StudentEnrollment = require("../models/StudentEnrollment");

// ======================================================
// generateRollNumber
//
// SCHOOL scope: { academicSession, class, section }
// COLLEGE scope: { academicSession, program, currentSemester }
//
// Existing enrollments ke beech se sabse bada numeric roll number
// dhoondh ke +1 karta hai — taaki dono flows (naya student create,
// promotion, enrollment API) SAME logic use karein aur do students
// ke roll numbers kabhi collide na hon.
//
// `session` optional hai — transaction ke andar call karna ho to
// pass karo, warna undefined chalega.
// ======================================================

async function generateRollNumber(scope = {}, session = null) {
  const { academicSession, class: classId, section: sectionId, program: programId, currentSemester } = scope;

  if (!academicSession) {
    throw new Error("generateRollNumber requires an academicSession");
  }

  const query = { academicSession };

  if (classId) {
    query.class = classId;
    query.section = sectionId || null;
  } else if (programId) {
    query.program = programId;
    query.currentSemester = currentSemester;
  } else {
    throw new Error("generateRollNumber requires either { class, section } or { program, currentSemester }");
  }

  let find = StudentEnrollment.find(query).select("rollNumber").lean();

  if (session) {
    find = find.session(session);
  }

  const existing = await find;

  let maxNumber = 0;

  for (const entry of existing) {
    const numeric = parseInt(String(entry.rollNumber).replace(/\D/g, ""), 10);

    if (!Number.isNaN(numeric) && numeric > maxNumber) {
      maxNumber = numeric;
    }
  }

  return String(maxNumber + 1);
}

module.exports = generateRollNumber;