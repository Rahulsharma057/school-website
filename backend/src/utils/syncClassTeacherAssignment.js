const TeacherAssignment = require("../models/TeacherAssignment");
const AcademicSession = require("../models/AcademicSession");

// ======================================================
// SYNC CLASS TEACHER ASSIGNMENT
//
// Class.classTeacher and Section.sectionTeacher can be set directly
// from the Classes/Sections admin pages — but a teacher's own portal
// (attendance marking, result entry, the "Class Teacher Of" label on
// their profile) reads exclusively from TeacherAssignment. Without
// this, setting someone as classTeacher/sectionTeacher there never
// created a matching TeacherAssignment row, so that teacher's class
// never showed up anywhere in their own account.
//
// Mirrors teacherAssignmentController.assignTeacher's own demotion
// rule (only flip isClassTeacher off, keep the row if it still carries
// a real subject) so a class-teacher's separate subject-teaching
// assignment is never destroyed by this sync.
// ======================================================

async function syncClassTeacherAssignment({
  classId,
  sectionId = null,
  teacherId = null,
  assignedBy = null,
}) {
  const academicSession = await AcademicSession.findOne({ isActive: true });

  // No active session to attach the assignment to — nothing to sync.
  // Class.classTeacher/Section.sectionTeacher still saved fine; this
  // just can't create the portal-visible assignment yet.
  if (!academicSession) return;

  // At most one ACTIVE-OR-INACTIVE row can hold isClassTeacher:true for
  // this exact class+section+session slot (TeacherAssignment's own
  // partial unique index enforces this regardless of status).
  const currentHolder = await TeacherAssignment.findOne({
    class: classId,
    section: sectionId,
    academicSession: academicSession._id,
    isClassTeacher: true,
  });

  if (currentHolder && String(currentHolder.teacher) === String(teacherId)) {
    if (currentHolder.status !== "ACTIVE") {
      currentHolder.status = "ACTIVE";
      await currentHolder.save();
    }
    return;
  }

  if (currentHolder) {
    currentHolder.isClassTeacher = false;

    // Only retire the row entirely when it was purely a class-teacher
    // marker (no real subject) — otherwise the old class teacher keeps
    // whatever genuine subject-teaching assignment this row represents.
    if (!currentHolder.subject) {
      currentHolder.status = "INACTIVE";
    }

    await currentHolder.save();
  }

  if (!teacherId) return;

  // Reuse a prior record for this exact (teacher, class, section,
  // session, subject: "") combo if one exists — e.g. this teacher held
  // this class-teacher slot before and was replaced. Creating a brand
  // new document in that case would collide with TeacherAssignment's
  // own unique index on that key.
  const priorRecord = await TeacherAssignment.findOne({
    teacher: teacherId,
    class: classId,
    section: sectionId,
    academicSession: academicSession._id,
    subject: "",
  });

  if (priorRecord) {
    priorRecord.isClassTeacher = true;
    priorRecord.status = "ACTIVE";
    priorRecord.assignedBy = assignedBy;
    await priorRecord.save();
    return;
  }

  await TeacherAssignment.create({
    teacher: teacherId,
    class: classId,
    section: sectionId,
    academicSession: academicSession._id,
    subject: "",
    isClassTeacher: true,
    status: "ACTIVE",
    assignedBy,
  });
}

module.exports = syncClassTeacherAssignment;
