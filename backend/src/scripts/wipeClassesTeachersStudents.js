/**
 * ONE-OFF: wipe all Class / Teacher / Student instance data (dev reset).
 *
 * Deletes every Class/Section, every TeacherProfile/User(TEACHER) and
 * every StudentProfile/User(STUDENT), plus the records that only exist
 * to reference them (results, attendance, fees, enrollments, salary,
 * leave, timetable, assessments/submissions).
 *
 * Explicitly NOT touched (structural/config data, same convention as
 * seedStudentData.js): School, AcademicSession, Subject, Exam
 * definitions, FeeStructure, SalaryStructure templates*, Holiday,
 * Program, PeriodSlot, Syllabus, SchoolClass (public "classes we
 * offer" listing), Chat*, Task*, admin/principal/accountant Users.
 *
 * *SalaryStructure IS deleted here — unlike FeeStructure (a reusable
 * template), it stores one row per actual teacher (`teacher` is a
 * required ref), so it is teacher instance data, not a template.
 *
 * Run:  node src/scripts/wipeClassesTeachersStudents.js
 */

const mongoose = require("mongoose");
require("dotenv").config();

const User = require("../models/User");

const StudentProfile = require("../models/StudentProfile");
const StudentEnrollment = require("../models/StudentEnrollment");
const StudentFee = require("../models/StudentFee");
const FeePayment = require("../models/FeePayment");
const AcademicHistory = require("../models/AcademicHistory");
const Result = require("../models/Result");
const FinalResult = require("../models/FinalResult");
const Attendance = require("../models/Attendance");
const Submission = require("../models/Submission");
const Assessment = require("../models/Assessment");

const TeacherProfile = require("../models/TeacherProfile");
const TeacherAssignment = require("../models/TeacherAssignment");
const TeacherAttendance = require("../models/TeacherAttendance");
const LeaveRequest = require("../models/LeaveRequest");
const LeaveQuota = require("../models/LeaveQuota");
const MonthlySalary = require("../models/MonthlySalary");
const SalaryAdjustment = require("../models/SalaryAdjustment");
const SalaryStructure = require("../models/SalaryStructure");

const Timetable = require("../models/Timetable");
const Section = require("../models/Section");
const Class = require("../models/Class");

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected: ${mongoose.connection.name}`);

  const counts = {};
  const del = async (label, model, filter = {}) => {
    const res = await model.deleteMany(filter);
    counts[label] = res.deletedCount;
  };

  // Student-side instance data (children first, profile/user last)
  await del("Result", Result);
  await del("FinalResult", FinalResult);
  await del("Attendance", Attendance);
  await del("Submission", Submission);
  await del("Assessment", Assessment);
  await del("AcademicHistory", AcademicHistory);
  await del("FeePayment", FeePayment);
  await del("StudentFee", StudentFee);
  await del("StudentEnrollment", StudentEnrollment);
  await del("StudentProfile", StudentProfile);
  await del("User(STUDENT)", User, { role: "STUDENT" });

  // Teacher-side instance data
  await del("SalaryAdjustment", SalaryAdjustment);
  await del("MonthlySalary", MonthlySalary);
  await del("SalaryStructure", SalaryStructure);
  await del("LeaveRequest", LeaveRequest);
  await del("LeaveQuota", LeaveQuota);
  await del("TeacherAttendance", TeacherAttendance);
  await del("TeacherAssignment", TeacherAssignment);
  await del("TeacherProfile", TeacherProfile);
  await del("User(TEACHER)", User, { role: "TEACHER" });

  // Class/Section structure
  await del("Timetable", Timetable);
  await del("Section", Section);
  await del("Class", Class);

  console.log("Deleted counts:");
  console.log(counts);

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
