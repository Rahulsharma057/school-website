/**
 * ======================================================
 * SEED: Student / Enrollment demo data
 * ======================================================
 *
 * The 334 StudentProfile / 319 User(STUDENT) records that existed
 * before this script predate the StudentEnrollment architecture
 * (every one of them had ZERO StudentEnrollment records) and are
 * explicitly disposable dummy/test data, not production data.
 *
 * This script:
 *   1. Clears that disposable student data (and the dummy academic
 *      records that only exist to reference it — results, attendance,
 *      fees, etc.) so the DB is left in a consistent state.
 *   2. Seeds a small, clean, realistic dataset that actually exercises
 *      the full AcademicSession -> Class -> Section -> StudentEnrollment
 *      chain, using the SAME generator utilities and sync service the
 *      real application uses (generateAdmissionNumber,
 *      generateEnrollmentNumber, generateRollNumber,
 *      syncProfileFromEnrollment) — nothing here is hand-typed that the
 *      app would normally auto-generate.
 *
 * Explicitly NOT touched: School, AcademicSession (reused as-is),
 * existing Class/Section docs, TeacherProfile/TeacherAssignment,
 * FeeStructure, Subject, Syllabus, Exam definitions, Holidays,
 * Salary*, Chat*, Task*, FormEntry, Admin/staff Users.
 *
 * Safe to re-run: clears its own previous output first.
 *
 * Run:  node src/seeds/seedStudentData.js
 */

const mongoose = require("mongoose");
require("dotenv").config();

const User = require("../models/User");
const StudentProfile = require("../models/StudentProfile");
const StudentEnrollment = require("../models/StudentEnrollment");
const AcademicHistory = require("../models/AcademicHistory");
const AcademicSession = require("../models/AcademicSession");
const Class = require("../models/Class");
const Section = require("../models/Section");
const School = require("../models/School");
const Result = require("../models/Result");
const FinalResult = require("../models/FinalResult");
const Attendance = require("../models/Attendance");
const Submission = require("../models/Submission");
const StudentFee = require("../models/StudentFee");
const FeePayment = require("../models/FeePayment");

const { hashPassword } = require("../services/authService");
const generateAdmissionNumber = require("../utils/generateAdmissionNumber");
const generateEnrollmentNumber = require("../utils/generateEnrollmentNumber");
const generateRollNumber = require("../utils/generateRollNumber");
const { syncProfileFromEnrollment } = require("../services/enrollmentSyncService");

const SEED_PASSWORD = "Student@12345";

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected to database.\n");

  const summary = {
    cleared: {},
    seeded: {},
  };

  // ======================================================
  // STEP 1 — CLEAR disposable dummy student data
  // ======================================================
  console.log("=== STEP 1: Clearing disposable dummy student data ===");

  const studentUserIds = (await User.find({ role: "STUDENT" }).select("_id").lean()).map((u) => u._id);
  const studentProfileIds = (await StudentProfile.find({}).select("_id").lean()).map((p) => p._id);

  const [resultsDel, finalResultsDel, attendanceDel, submissionsDel, historyDel, feesDel, paymentsDel, enrollmentsDel] =
    await Promise.all([
      Result.deleteMany({ student: { $in: studentUserIds } }),
      FinalResult.deleteMany({ student: { $in: studentUserIds } }),
      Attendance.deleteMany({ student: { $in: studentUserIds } }),
      Submission.deleteMany({ student: { $in: studentUserIds } }),
      AcademicHistory.deleteMany({ student: { $in: studentUserIds } }),
      StudentFee.deleteMany({ student: { $in: studentProfileIds } }),
      FeePayment.deleteMany({ student: { $in: studentProfileIds } }),
      StudentEnrollment.deleteMany({}),
    ]);

  const profilesDel = await StudentProfile.deleteMany({});
  const usersDel = await User.deleteMany({ role: "STUDENT" });

  summary.cleared = {
    users: usersDel.deletedCount,
    studentProfiles: profilesDel.deletedCount,
    studentEnrollments: enrollmentsDel.deletedCount,
    results: resultsDel.deletedCount,
    finalResults: finalResultsDel.deletedCount,
    attendance: attendanceDel.deletedCount,
    submissions: submissionsDel.deletedCount,
    academicHistory: historyDel.deletedCount,
    studentFees: feesDel.deletedCount,
    feePayments: paymentsDel.deletedCount,
  };

  console.log("Cleared:", summary.cleared, "\n");

  // ======================================================
  // STEP 2 — AcademicSessions (reuse existing — already has a
  // previous + current session; not disposable, not recreated)
  // ======================================================
  console.log("=== STEP 2: Academic Sessions (reusing existing) ===");

  const school = await School.findOne();

  if (!school) {
    throw new Error("No School document found — cannot seed without one.");
  }

  const sessions = await AcademicSession.find({ school: school._id }).sort({ startDate: 1 });

  if (sessions.length < 2) {
    throw new Error(
      `Expected at least 2 AcademicSessions (previous + current) to already exist, found ${sessions.length}. ` +
        "This script intentionally does not invent new sessions — create them first via the Academic Sessions admin screen.",
    );
  }

  const previousSession = sessions[0];
  const currentSession = sessions.find((s) => s.isActive) || sessions[sessions.length - 1];

  console.log(`  Previous session: ${previousSession.code} (${previousSession.status})`);
  console.log(`  Current session:  ${currentSession.code} (${currentSession.status}, active=${currentSession.isActive})\n`);

  summary.seeded.academicSessions = 0; // none created — reused

  // ======================================================
  // STEP 3 & 4 — Classes + Sections (fresh, clearly-named, don't
  // touch/replace any existing Class/Section documents)
  // ======================================================
  console.log("=== STEP 3-4: Classes + Sections ===");

  const classDefs = ["Class 5", "Class 6", "Class 8"];
  const classes = {};

  for (const className of classDefs) {
    let classDoc = await Class.findOne({ school: school._id, className });

    if (!classDoc) {
      classDoc = await Class.create({
        school: school._id,
        className,
        hasSections: true,
        sections: [],
      });
    }

    classes[className] = classDoc;
  }

  const sections = {}; // sections[className][sectionName] = Section doc

  for (const className of classDefs) {
    const classDoc = classes[className];
    sections[className] = {};

    for (const sectionName of ["A", "B"]) {
      let sectionDoc = await Section.findOne({ class: classDoc._id, name: sectionName });

      if (!sectionDoc) {
        sectionDoc = await Section.create({
          class: classDoc._id,
          name: sectionName,
          capacity: 40,
        });

        await Class.findByIdAndUpdate(classDoc._id, { $addToSet: { sections: sectionDoc._id } });
      }

      sections[className][sectionName] = sectionDoc;
    }
  }

  summary.seeded.classes = classDefs.length;
  summary.seeded.sections = classDefs.length * 2;

  console.log(`  Classes ready: ${classDefs.join(", ")}`);
  console.log(`  Sections ready: A, B under each\n`);

  // ======================================================
  // STEP 5-8 — Users, StudentProfiles, StudentEnrollments,
  // currentEnrollment — using the REAL generators/sync service.
  // ======================================================
  console.log("=== STEP 5-8: Students, Profiles, Enrollments ===");

  const hashedPassword = await hashPassword(SEED_PASSWORD);
  const createdStudents = [];

  async function createFreshStudent({ name, email, classDoc, sectionDoc, academicSession }) {
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: "STUDENT",
    });

    const admissionNumber = await generateAdmissionNumber();
    const rollNumber = await generateRollNumber({
      academicSession: academicSession._id,
      class: classDoc._id,
      section: sectionDoc._id,
    });
    const enrollmentNumber = await generateEnrollmentNumber(academicSession._id);

    const profile = await StudentProfile.create({
      user: user._id,
      institutionType: "SCHOOL",
      class: classDoc._id,
      section: sectionDoc._id,
      rollNumber,
      admissionNumber,
    });

    const enrollment = await StudentEnrollment.create({
      student: user._id,
      academicSession: academicSession._id,
      class: classDoc._id,
      section: sectionDoc._id,
      rollNumber,
      enrollmentNumber,
      admissionNumber,
      institutionType: "SCHOOL",
      enrollmentType: "FRESH_ADMISSION",
      createdBy: user._id,
    });

    await syncProfileFromEnrollment(enrollment, {});

    return { user, profile, enrollment };
  }

  // ---- Student A: has history in the PREVIOUS session (Class 5 / A),
  // then promoted into the CURRENT session (Class 6 / B) — exercises
  // the full promotion chain right in the seed data.
  const studentA = await createFreshStudent({
    name: "Aarav Sharma",
    email: "aarav.sharma.seed@example.com",
    classDoc: classes["Class 5"],
    sectionDoc: sections["Class 5"].A,
    academicSession: previousSession,
  });

  const promotedRoll = await generateRollNumber({
    academicSession: currentSession._id,
    class: classes["Class 6"]._id,
    section: sections["Class 6"].B._id,
  });
  const promotedEnrollmentNumber = await generateEnrollmentNumber(currentSession._id);

  const studentAEnrollment2 = await StudentEnrollment.create({
    student: studentA.user._id,
    academicSession: currentSession._id,
    class: classes["Class 6"]._id,
    section: sections["Class 6"].B._id,
    rollNumber: promotedRoll,
    enrollmentNumber: promotedEnrollmentNumber,
    admissionNumber: studentA.profile.admissionNumber,
    institutionType: "SCHOOL",
    enrollmentType: "PROMOTION",
    createdBy: studentA.user._id,
  });

  await syncProfileFromEnrollment(studentAEnrollment2, {});

  await AcademicHistory.create({
    student: studentA.user._id,
    academicSession: previousSession._id,
    class: classes["Class 5"]._id,
    rollNumber: studentA.enrollment.rollNumber,
    academicYear: previousSession.academicYear || previousSession.code,
    result: "PROMOTED",
    promotedBy: studentA.user._id,
  });

  createdStudents.push({ ...studentA, label: "Student A (Aarav Sharma) — promoted" });

  // ---- Student B: fresh admission, current session only, Class 5 / A
  const studentB = await createFreshStudent({
    name: "Priya Verma",
    email: "priya.verma.seed@example.com",
    classDoc: classes["Class 5"],
    sectionDoc: sections["Class 5"].A,
    academicSession: currentSession,
  });
  createdStudents.push({ ...studentB, label: "Student B (Priya Verma) — fresh, current session only" });

  // ---- Student C: fresh admission, current session only, Class 8 / A
  const studentC = await createFreshStudent({
    name: "Rohan Gupta",
    email: "rohan.gupta.seed@example.com",
    classDoc: classes["Class 8"],
    sectionDoc: sections["Class 8"].A,
    academicSession: currentSession,
  });
  createdStudents.push({ ...studentC, label: "Student C (Rohan Gupta) — fresh, current session only" });

  // ---- A few more, for variety across classes/sections/roll numbers
  const extras = [
    { name: "Kabir Singh", className: "Class 5", section: "A" },
    { name: "Ananya Iyer", className: "Class 5", section: "B" },
    { name: "Vivaan Rao", className: "Class 6", section: "A" },
    { name: "Diya Nair", className: "Class 6", section: "B" },
    { name: "Ishaan Menon", className: "Class 8", section: "A" },
    { name: "Saanvi Joshi", className: "Class 8", section: "B" },
  ];

  for (const extra of extras) {
    const slug = extra.name.toLowerCase().replace(/\s+/g, ".");
    const created = await createFreshStudent({
      name: extra.name,
      email: `${slug}.seed@example.com`,
      classDoc: classes[extra.className],
      sectionDoc: sections[extra.className][extra.section],
      academicSession: currentSession,
    });
    createdStudents.push({ ...created, label: `${extra.name} — fresh, current session, ${extra.className}/${extra.section}` });
  }

  // ---- A few more students still sitting in the PREVIOUS session,
  // not yet promoted — these exist so the promotion API can actually
  // be exercised end-to-end afterward (PROMOTED / HOLD_BACK / LEFT),
  // the same way Student A's history was created, just not
  // pre-promoted here.
  const pendingPromotion = [
    { name: "Meera Kapoor", className: "Class 5", section: "A" },
    { name: "Arjun Malhotra", className: "Class 5", section: "A" },
    { name: "Kavya Reddy", className: "Class 5", section: "A" },
  ];

  for (const p of pendingPromotion) {
    const slug = p.name.toLowerCase().replace(/\s+/g, ".");
    const created = await createFreshStudent({
      name: p.name,
      email: `${slug}.seed@example.com`,
      classDoc: classes[p.className],
      sectionDoc: sections[p.className][p.section],
      academicSession: previousSession,
    });
    createdStudents.push({
      ...created,
      label: `${p.name} — previous session only, awaiting promotion`,
    });
  }

  summary.seeded.users = createdStudents.length;
  summary.seeded.studentProfiles = createdStudents.length;
  summary.seeded.studentEnrollments = createdStudents.length + 1; // +1 for Student A's second (promoted) enrollment

  // ======================================================
  // STEP 9 — Verify references
  // ======================================================
  console.log("\n=== STEP 9: Verifying references ===");

  for (const s of createdStudents) {
    const freshProfile = await StudentProfile.findById(s.profile._id).populate("currentEnrollment");
    if (!freshProfile.currentEnrollment) {
      throw new Error(`VERIFICATION FAILED: ${s.label} has no currentEnrollment set`);
    }
    if (String(freshProfile.currentEnrollment.student) !== String(s.user._id)) {
      throw new Error(`VERIFICATION FAILED: ${s.label} currentEnrollment.student mismatch`);
    }
  }
  console.log("  All seeded students have a valid currentEnrollment pointing back to the right student.\n");

  // ======================================================
  // STEP 10 — Seed summary
  // ======================================================
  console.log("=== SEED SUMMARY ===");
  console.log("Cleared:", JSON.stringify(summary.cleared, null, 2));
  console.log("Seeded:", JSON.stringify(summary.seeded, null, 2));

  console.log("\n--- Sample students ---");

  for (const s of createdStudents) {
    const profile = await StudentProfile.findById(s.profile._id)
      .populate("user", "name email")
      .populate({
        path: "currentEnrollment",
        populate: [
          { path: "academicSession", select: "code" },
          { path: "class", select: "className" },
          { path: "section", select: "name" },
        ],
      });

    const historyCount = await StudentEnrollment.countDocuments({ student: s.user._id });

    console.log(`\n${s.label}`);
    console.log(`  Name:              ${profile.user.name}`);
    console.log(`  Email:             ${profile.user.email}`);
    console.log(`  Admission Number:  ${profile.admissionNumber}`);
    console.log(`  Current Session:   ${profile.currentEnrollment.academicSession.code}`);
    console.log(`  Current Class:     ${profile.currentEnrollment.class.className}`);
    console.log(`  Current Section:   ${profile.currentEnrollment.section.name}`);
    console.log(`  Roll Number:       ${profile.currentEnrollment.rollNumber}`);
    console.log(`  Enrollment Number: ${profile.currentEnrollment.enrollmentNumber}`);
    console.log(`  Enrollment History Count: ${historyCount}`);
  }

  console.log(`\nAll seeded student accounts use password: ${SEED_PASSWORD}`);
  console.log("\nSeed complete.");

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("\nSEED FAILED:", err);
  process.exit(1);
});
