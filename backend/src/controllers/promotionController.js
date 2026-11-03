const mongoose = require("mongoose");

const AcademicHistory = require("../models/AcademicHistory");
const AcademicSession = require("../models/AcademicSession");
const Class = require("../models/Class");
const Section = require("../models/Section");
const StudentEnrollment = require("../models/StudentEnrollment");
const Result = require("../models/Result");
const User = require("../models/User");

const { syncProfileFromEnrollment } = require("../services/enrollmentSyncService");
const generateRollNumber = require("../utils/generateRollNumber");
const generateEnrollmentNumber = require("../utils/generateEnrollmentNumber");

const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");

// Small local error type so validation failures inside bulkPromote's
// transaction can be told apart from unexpected errors without
// status-coding by hand at every throw site.
class ApiValidationError extends Error {}

// Results that move the student into a new class (toClassId required).
const CLASS_CHANGE_RESULTS = ["PROMOTED", "CONDITIONAL_PROMOTION"];

// Results that keep the student in their current class, but still roll
// them into a new academic session (repeating the grade).
const REPEAT_RESULTS = ["HOLD_BACK", "FAILED"];

// Results that end the student's relationship with this school for now
// — no new enrollment is created. "LEFT" also covers "transferred to
// another school" (there's no separate TRANSFERRED promotion outcome:
// StudentEnrollment's own "TRANSFERRED" status already means something
// different — an intra-school class/section change signal used by
// updateEnrollmentStatus — so reusing it here for "left the school"
// would collide with that existing meaning).
const TERMINAL_RESULTS = ["GRADUATED", "LEFT"];

const ALLOWED_RESULTS = [...CLASS_CHANGE_RESULTS, ...REPEAT_RESULTS, ...TERMINAL_RESULTS];

// =====================================================
// GET STUDENTS ELIGIBLE FOR PROMOTION
//
// GET /promotions/class/:classId/students?academicSessionId=&sectionId=
//
// FIX: previously sourced students from StudentProfile filtered only by
// {class, status: ACTIVE} — completely ignoring academic session and
// section, so it could show students who aren't even enrolled in the
// session being promoted, or mix sections together. The real "who is
// currently in this class/section this session" answer lives on
// StudentEnrollment, so that's the source of truth here now.
// =====================================================

exports.getClassStudentsForPromotion = asyncHandler(async (req, res) => {
  const { classId } = req.params;
  const { academicSessionId, sectionId } = req.query;

  if (!mongoose.Types.ObjectId.isValid(classId)) {
    return res.status(400).json(new ApiResponse(400, null, "Invalid class ID"));
  }

  if (!academicSessionId || !mongoose.Types.ObjectId.isValid(academicSessionId)) {
    return res.status(400).json(new ApiResponse(400, null, "academicSessionId is required"));
  }

  const classData = await Class.findById(classId);

  if (!classData) {
    return res.status(404).json(new ApiResponse(404, null, "Class not found"));
  }

  if (classData.hasSections && !sectionId) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "sectionId is required — this class has sections enabled"));
  }

  if (!classData.hasSections && sectionId) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "This class does not have sections enabled; sectionId must not be provided"));
  }

  const filter = {
    academicSession: academicSessionId,
    class: classId,
    status: "ACTIVE",
  };

  if (sectionId) {
    filter.section = sectionId;
  }

  const enrollments = await StudentEnrollment.find(filter)
    .populate("student", "name email")
    .populate("section", "name")
    .sort({ rollNumber: 1 });

  const students = enrollments.map((enrollment) => ({
    enrollmentId: enrollment._id,
    student: enrollment.student,
    rollNumber: enrollment.rollNumber,
    section: enrollment.section,
  }));

  res.json(new ApiResponse(200, students, "Students fetched for promotion"));
});

// =====================================================
// GET STUDENTS WITH FINAL RESULT (unchanged purpose — informational
// pass/fail summary for a class before promoting. Kept scoped to an
// explicit AcademicSession instead of a free-floating "current year"
// guess, and no longer calls a function that was never defined.)
// =====================================================

exports.getPromotionResult = asyncHandler(async (req, res) => {
  const { classId, academicSessionId } = req.query;

  if (!classId) {
    return res.status(400).json(new ApiResponse(400, null, "classId is required"));
  }

  if (!academicSessionId) {
    return res.status(400).json(new ApiResponse(400, null, "academicSessionId is required"));
  }

  const academicSession = await AcademicSession.findById(academicSessionId);

  if (!academicSession) {
    return res.status(404).json(new ApiResponse(404, null, "Academic session not found"));
  }

  // FIX: Exam/Result historically only carried a free-text academicYear
  // label, so this matched on that string alone. Exam now also carries
  // a real academicSession ObjectId (backfilled by the migration script
  // for old records, auto-set on create for new ones) — matching on
  // EITHER means a newly-created exam links reliably even if its
  // academicYear string happens to be formatted differently from this
  // session's own label, while an exam that hasn't been migrated yet
  // still matches exactly as it always did.
  const year = academicSession.academicYear || academicSession.code;

  const enrollments = await StudentEnrollment.find({
    academicSession: academicSessionId,
    class: classId,
    status: "ACTIVE",
  })
    .populate("student", "name email")
    .sort({ rollNumber: 1 });

  const studentIds = enrollments.map((e) => e.student?._id).filter(Boolean);

  const results = await Result.find({
    student: { $in: studentIds },
  }).populate({
    path: "exam",
    match: {
      resultContribution: true,
      $or: [{ academicSession: academicSessionId }, { academicYear: year }],
    },
    select: "examName examType weightage isFinal sequence",
  });

  const resultMap = new Map();

  for (const enrollment of enrollments) {
    const studentId = enrollment.student?._id;

    const studentResults = results.filter(
      (r) => String(r.student) === String(studentId) && r.exam,
    );

    let weighted = 0;
    let weight = 0;
    let failed = false;

    for (const r of studentResults) {
      const examWeight = Number(r.exam.weightage || 0);

      weighted += r.percentage * examWeight;
      weight += examWeight;

      // FIX: Result's own pass/fail field is named `status` (set from
      // calculateResult()'s local `overallStatus` variable at save time
      // — see resultController.js's enterResult) — there is no
      // `overallStatus` field on the Result document itself. Reading
      // r.overallStatus here was always undefined, so `failed` could
      // never become true and this endpoint reported every student as
      // PASS regardless of their actual result.
      if (r.status === "FAIL") {
        failed = true;
      }
    }

    const percentage = weight > 0 ? Number((weighted / weight).toFixed(2)) : 0;

    resultMap.set(String(studentId), {
      percentage,
      status: failed ? "FAIL" : "PASS",
      exams: studentResults.map((r) => ({
        exam: r.exam.examName,
        percentage: r.percentage,
        status: r.status,
      })),
    });
  }

  const data = enrollments.map((enrollment) => ({
    enrollmentId: enrollment._id,
    student: enrollment.student,
    rollNumber: enrollment.rollNumber,
    result: resultMap.get(String(enrollment.student?._id)) || {
      percentage: 0,
      status: "NO_RESULT",
      exams: [],
    },
  }));

  res.json(new ApiResponse(200, data, "Promotion results fetched successfully"));
});

// =====================================================
// BULK PROMOTE
//
// Flow enforced here:
//
//   fromAcademicSession + fromClass (+ fromSection)
//     -> the class/session the selected students are currently in
//   toAcademicSession + toClass (+ toSection)
//     -> where PROMOTED / CONDITIONAL_PROMOTION students land
//
// HOLD_BACK / FAILED students move into toAcademicSession but stay in
// their current (from) class/section — they repeat the grade.
// GRADUATED students get no new enrollment at all.
//
// Every enrollment listed must actually match fromAcademicSession +
// fromClass (+ fromSection) — this is what stops an admin (or a bad
// request) from promoting a student who isn't even in the selected
// class/session. The whole batch is one transaction: if any row fails
// validation, nothing is written.
// =====================================================

exports.bulkPromote = asyncHandler(async (req, res) => {
  const {
    fromAcademicSessionId,
    fromClassId,
    fromSectionId,
    toAcademicSessionId,
    toClassId,
    toSectionId,
    promotions,
  } = req.body;

  if (!Array.isArray(promotions) || !promotions.length) {
    return res.status(400).json(new ApiResponse(400, null, "Promotions list is required"));
  }

  if (!fromAcademicSessionId || !fromClassId) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "fromAcademicSessionId and fromClassId are required"));
  }

  if (!toAcademicSessionId) {
    return res.status(400).json(new ApiResponse(400, null, "toAcademicSessionId is required"));
  }

  for (const item of promotions) {
    if (!item?.enrollmentId || !ALLOWED_RESULTS.includes(item?.result)) {
      return res
        .status(400)
        .json(
          new ApiResponse(
            400,
            null,
            `Each promotion needs a valid enrollmentId and result (one of ${ALLOWED_RESULTS.join(", ")})`,
          ),
        );
    }
  }

  const needsTargetClass = promotions.some((item) => CLASS_CHANGE_RESULTS.includes(item.result));

  if (needsTargetClass && !toClassId) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "toClassId is required for PROMOTED / CONDITIONAL_PROMOTION students"));
  }

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    // A MongoDB ClientSession only supports one in-flight operation at a
    // time — Promise.all-ing multiple .session(session) queries throws
    // "ConflictingOperationInProgress". Sequential awaits instead.
    const fromSession = await AcademicSession.findById(fromAcademicSessionId).session(session);
    const toSession = await AcademicSession.findById(toAcademicSessionId).session(session);
    const fromClass = await Class.findById(fromClassId).session(session);

    if (!fromSession) {
      throw new ApiValidationError("Source academic session not found");
    }

    if (!toSession) {
      throw new ApiValidationError("Target academic session not found");
    }

    if (!fromClass) {
      throw new ApiValidationError("Source class not found");
    }

    if (
      fromSession.school &&
      toSession.school &&
      String(fromSession.school) !== String(toSession.school)
    ) {
      throw new ApiValidationError("Source and target academic sessions belong to different schools");
    }

    if (
      fromClass.school &&
      fromSession.school &&
      String(fromClass.school) !== String(fromSession.school)
    ) {
      throw new ApiValidationError("Source class does not belong to the source academic session's school");
    }

    let fromSection = null;

    if (fromClass.hasSections) {
      if (!fromSectionId) {
        throw new ApiValidationError("fromSectionId is required — the source class has sections enabled");
      }

      fromSection = await Section.findOne({ _id: fromSectionId, class: fromClassId }).session(session);

      if (!fromSection) {
        throw new ApiValidationError("Source section does not belong to the source class");
      }
    } else if (fromSectionId) {
      throw new ApiValidationError("The source class does not have sections enabled; fromSectionId must not be provided");
    }

    let toClass = null;
    let toSection = null;

    if (toClassId) {
      toClass = await Class.findById(toClassId).session(session);

      if (!toClass) {
        throw new ApiValidationError("Target class not found");
      }

      if (toClass.school && toSession.school && String(toClass.school) !== String(toSession.school)) {
        throw new ApiValidationError("Target class does not belong to the target academic session's school");
      }

      if (toClass.hasSections) {
        if (!toSectionId) {
          throw new ApiValidationError("toSectionId is required — the target class has sections enabled");
        }

        toSection = await Section.findOne({ _id: toSectionId, class: toClassId }).session(session);

        if (!toSection) {
          throw new ApiValidationError("Target section does not belong to the target class");
        }
      } else if (toSectionId) {
        throw new ApiValidationError("The target class does not have sections enabled; toSectionId must not be provided");
      }
    }

    const results = [];

    for (const item of promotions) {
      const { enrollmentId, result, remarks } = item;

      const enrollment = await StudentEnrollment.findById(enrollmentId).session(session);

      if (!enrollment) {
        throw new ApiValidationError(`Enrollment ${enrollmentId} not found`);
      }

      if (enrollment.status !== "ACTIVE") {
        throw new ApiValidationError(`Enrollment ${enrollmentId} is not an active enrollment`);
      }

      if (
        String(enrollment.academicSession) !== String(fromAcademicSessionId) ||
        String(enrollment.class || "") !== String(fromClassId) ||
        String(enrollment.section || "") !== String(fromSectionId || "")
      ) {
        throw new ApiValidationError(
          `Enrollment ${enrollmentId} does not match the selected source session/class/section`,
        );
      }

      const alreadyInTargetSession = await StudentEnrollment.findOne({
        student: enrollment.student,
        academicSession: toAcademicSessionId,
      }).session(session);

      if (alreadyInTargetSession && !TERMINAL_RESULTS.includes(result)) {
        throw new ApiValidationError(
          `Student is already enrolled in the target academic session (enrollment ${enrollmentId})`,
        );
      }

      // Historical record of the year that just concluded — always
      // written, regardless of outcome.
      await AcademicHistory.create(
        [
          {
            student: enrollment.student,
            academicSession: fromAcademicSessionId,
            class: fromClassId,
            rollNumber: enrollment.rollNumber,
            academicYear: fromSession.academicYear || fromSession.code,
            result,
            remarks: remarks || "",
            promotedBy: req.user._id,
          },
        ],
        { session },
      );

      if (CLASS_CHANGE_RESULTS.includes(result)) {
        const newRollNumber = await generateRollNumber(
          { academicSession: toAcademicSessionId, class: toClassId, section: toSection?._id || null },
          session,
        );

        const newEnrollmentNumber = await generateEnrollmentNumber(toAcademicSessionId, session);

        const [newEnrollment] = await StudentEnrollment.create(
          [
            {
              student: enrollment.student,
              academicSession: toAcademicSessionId,
              class: toClassId,
              section: toSection?._id || null,
              rollNumber: newRollNumber,
              enrollmentNumber: newEnrollmentNumber,
              admissionNumber: enrollment.admissionNumber,
              institutionType: "SCHOOL",
              enrollmentType: "PROMOTION",
              createdBy: req.user._id,
            },
          ],
          { session },
        );

        await syncProfileFromEnrollment(newEnrollment, { session });

        results.push({ enrollmentId, result, newEnrollmentId: newEnrollment._id });
      } else if (REPEAT_RESULTS.includes(result)) {
        const newRollNumber = await generateRollNumber(
          { academicSession: toAcademicSessionId, class: fromClassId, section: fromSection?._id || null },
          session,
        );

        const newEnrollmentNumber = await generateEnrollmentNumber(toAcademicSessionId, session);

        const [newEnrollment] = await StudentEnrollment.create(
          [
            {
              student: enrollment.student,
              academicSession: toAcademicSessionId,
              class: fromClassId,
              section: fromSection?._id || null,
              rollNumber: newRollNumber,
              enrollmentNumber: newEnrollmentNumber,
              admissionNumber: enrollment.admissionNumber,
              institutionType: "SCHOOL",
              enrollmentType: "PROMOTION",
              createdBy: req.user._id,
            },
          ],
          { session },
        );

        await syncProfileFromEnrollment(newEnrollment, { session });

        results.push({ enrollmentId, result, newEnrollmentId: newEnrollment._id });
      } else if (TERMINAL_RESULTS.includes(result)) {
        // GRADUATED or LEFT — no new enrollment. Mark this (the
        // student's most recent) enrollment with the final outcome;
        // syncProfileFromEnrollment maps that status onto
        // StudentProfile.status too (see ENROLLMENT_TO_PROFILE_STATUS)
        // and keeps currentEnrollment pointed at this record, since
        // it's still the last real enrollment on file for the student.
        enrollment.status = result;
        enrollment.statusChangeDate = new Date();
        enrollment.statusChangeReason = result === "GRADUATED" ? "Graduated" : "Left the school";

        await enrollment.save({ session });
        await syncProfileFromEnrollment(enrollment, { session });

        await User.findByIdAndUpdate(enrollment.student, { isActive: false }, { session });

        results.push({ enrollmentId, result, newEnrollmentId: null });
      }
    }

    await session.commitTransaction();

    res.json(new ApiResponse(200, results, "Promotion process completed"));
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    if (error instanceof ApiValidationError) {
      return res.status(400).json(new ApiResponse(400, null, error.message));
    }

    if (error?.code === 11000) {
      return res
        .status(409)
        .json(new ApiResponse(409, null, "A student roll number or enrollment collided with an existing record"));
    }

    throw error;
  } finally {
    await session.endSession();
  }
});

// =====================================================
// STUDENT ACADEMIC HISTORY
// =====================================================

exports.getStudentHistory = asyncHandler(async (req, res) => {
  const studentId = req.user.role === "STUDENT" ? req.user._id : req.params.studentId;

  const history = await AcademicHistory.find({ student: studentId })
    .populate("class", "className")
    .populate("academicSession", "code name displayName")
    .sort({ createdAt: -1 });

  res.json(new ApiResponse(200, history, "Academic history fetched"));
});
