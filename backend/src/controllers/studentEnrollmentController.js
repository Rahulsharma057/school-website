const mongoose = require("mongoose");

const StudentEnrollment = require("../models/StudentEnrollment");
const AcademicSession = require("../models/AcademicSession");
const Class = require("../models/Class");
const Section = require("../models/Section");
const Program = require("../models/Program");
const User = require("../models/User");

const generateRollNumber = require("../utils/generateRollNumber");
const generateEnrollmentNumber = require("../utils/generateEnrollmentNumber");
const { syncProfileFromEnrollment } = require("../services/enrollmentSyncService");

const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");

const ENROLLMENT_POPULATE = [
  { path: "student", select: "name email" },
  { path: "academicSession", select: "code name" },
  { path: "class", select: "className hasSections" },
  { path: "section", select: "name" },
  { path: "program", select: "name code totalSemesters" },
];

function duplicateEnrollmentMessage(error) {
  const field = error?.keyPattern ? Object.keys(error.keyPattern) : [];

  if (field.includes("rollNumber")) {
    return "This roll number is already assigned in this class/section (or program/semester) for this session";
  }

  if (field.includes("enrollmentNumber")) {
    return "Enrollment number generation collided with an existing record — please retry";
  }

  return "This student is already enrolled in this academic session";
}

// =====================================================
// CREATE ENROLLMENT
//
// SCHOOL: needs class (+ section if class.hasSections)
// COLLEGE: needs program + currentSemester
// Exactly one of class/program must be provided.
//
// rollNumber is optional in the request now — if omitted, it's
// auto-generated via generateRollNumber() scoped to
// academicSession+class+section (or +program+currentSemester),
// same logic used everywhere else so numbers never collide.
// =====================================================

exports.createEnrollment = asyncHandler(async (req, res) => {
  const {
    student,
    academicSession,
    class: classId,
    section,
    program: programId,
    currentSemester,
    rollNumber: manualRollNumber,
    admissionNumber,
    enrollmentType,
    admissionDate,
    notes,
  } = req.body;

  if (!student || !academicSession || (!classId && !programId)) {
    return res.status(400).json(
      new ApiResponse(400, null, "Student, academic session, and either class or program are required"),
    );
  }

  if (classId && programId) {
    return res.status(400).json(
      new ApiResponse(400, null, "Provide either class or program, not both"),
    );
  }

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    // FIX: a MongoDB ClientSession can only have one operation in
    // flight at a time — running these two .session(session) queries
    // in parallel via Promise.all throws "ConflictingOperationInProgress"
    // (MongoServerError 117). Must be sequential awaits.
    const studentExists = await User.findById(student).session(session);
    const sessionExists = await AcademicSession.findById(academicSession).session(session);

    if (!studentExists) {
      await session.abortTransaction();
      return res.status(404).json(new ApiResponse(404, null, "Student not found"));
    }

    if (studentExists.role !== "STUDENT") {
      await session.abortTransaction();
      return res.status(400).json(new ApiResponse(400, null, "Selected user is not a student"));
    }

    if (!sessionExists) {
      await session.abortTransaction();
      return res.status(404).json(new ApiResponse(404, null, "Academic session not found"));
    }

    let classExists = null;
    let sectionExists = null;
    let programExists = null;

    // ==================================================
    // SCHOOL PATH
    // ==================================================

    if (classId) {
      classExists = await Class.findById(classId).session(session);

      if (!classExists) {
        await session.abortTransaction();
        return res.status(404).json(new ApiResponse(404, null, "Class not found"));
      }

      // Both Class and AcademicSession carry a `school` reference —
      // make sure this enrollment isn't mixing a class from one school
      // with an academic session from another (mirrors the same check
      // in teacherAssignmentController.validateSchoolAssignment).
      if (
        classExists.school &&
        sessionExists.school &&
        String(classExists.school) !== String(sessionExists.school)
      ) {
        await session.abortTransaction();
        return res.status(400).json(
          new ApiResponse(400, null, "Class and academic session belong to different schools"),
        );
      }

      if (classExists.hasSections) {
        if (!section) {
          await session.abortTransaction();
          return res.status(400).json(
            new ApiResponse(400, null, "Section is required for a class that has sections"),
          );
        }

        sectionExists = await Section.findById(section).session(session);

        if (!sectionExists) {
          await session.abortTransaction();
          return res.status(404).json(new ApiResponse(404, null, "Section not found"));
        }

        if (sectionExists.class.toString() !== classId.toString()) {
          await session.abortTransaction();
          return res.status(400).json(
            new ApiResponse(400, null, "Selected section does not belong to selected class"),
          );
        }
      } else if (section) {
        await session.abortTransaction();
        return res.status(400).json(
          new ApiResponse(400, null, "This class does not have sections enabled; section must not be provided"),
        );
      }
    }

    // ==================================================
    // COLLEGE PATH
    // ==================================================

    if (programId) {
      programExists = await Program.findById(programId).session(session);

      if (!programExists) {
        await session.abortTransaction();
        return res.status(404).json(new ApiResponse(404, null, "Program not found"));
      }

      if (
        programExists.school &&
        sessionExists.school &&
        String(programExists.school) !== String(sessionExists.school)
      ) {
        await session.abortTransaction();
        return res.status(400).json(
          new ApiResponse(400, null, "Program and academic session belong to different schools"),
        );
      }

      if (programExists.status !== "ACTIVE") {
        await session.abortTransaction();
        return res.status(400).json(new ApiResponse(400, null, "Selected program is inactive"));
      }

      if (!currentSemester || Number(currentSemester) < 1) {
        await session.abortTransaction();
        return res.status(400).json(new ApiResponse(400, null, "Valid currentSemester is required"));
      }

      if (Number(currentSemester) > Number(programExists.totalSemesters)) {
        await session.abortTransaction();
        return res.status(400).json(
          new ApiResponse(400, null, `currentSemester cannot be greater than ${programExists.totalSemesters}`),
        );
      }
    }

    const effectiveSectionId = sectionExists ? sectionExists._id : null;

    // ==================================================
    // ALREADY ENROLLED THIS SESSION?
    // ==================================================

    const existing = await StudentEnrollment.findOne({ student, academicSession }).session(session);

    if (existing) {
      await session.abortTransaction();
      return res.status(400).json(
        new ApiResponse(400, null, "Student is already enrolled in this academic session"),
      );
    }

    // ==================================================
    // CAPACITY CHECK (school + section only) — now inside the
    // same transaction as the create, so two concurrent requests
    // can't both pass the check and overfill a section.
    // ==================================================

    if (sectionExists && sectionExists.capacity) {
      const currentStrength = await StudentEnrollment.countDocuments({
        section: sectionExists._id,
        academicSession,
        status: "ACTIVE",
      }).session(session);

      if (currentStrength >= sectionExists.capacity) {
        await session.abortTransaction();
        return res.status(400).json(new ApiResponse(400, null, "Section capacity is full"));
      }
    }

    // ==================================================
    // ROLL NUMBER — auto-generated unless explicitly supplied
    // ==================================================

    const rollNumber = manualRollNumber
      ? String(manualRollNumber).trim()
      : await generateRollNumber(
          classId
            ? { academicSession, class: classId, section: effectiveSectionId }
            : { academicSession, program: programId, currentSemester: Number(currentSemester) },
          session,
        );

    const enrollmentNumber = await generateEnrollmentNumber(academicSession, session);

    const [enrollment] = await StudentEnrollment.create(
      [
        {
          student,
          academicSession,
          class: classId || null,
          section: effectiveSectionId,
          program: programId || null,
          currentSemester: programId ? Number(currentSemester) : null,
          rollNumber,
          enrollmentNumber,
          admissionNumber,
          enrollmentType,
          admissionDate,
          institutionType: classId ? "SCHOOL" : "COLLEGE",
          notes,
          createdBy: req.user?._id,
        },
      ],
      { session },
    );

    // ==================================================
    // SYNC — keep StudentProfile's denormalized class/section/
    // program/rollNumber/status in step with this enrollment.
    // ==================================================

    await syncProfileFromEnrollment(enrollment, { session });

    await session.commitTransaction();

    const populated = await StudentEnrollment.findById(enrollment._id).populate(ENROLLMENT_POPULATE);

    res.status(201).json(new ApiResponse(201, populated, "Student enrolled successfully"));
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    if (error?.code === 11000) {
      return res.status(409).json(new ApiResponse(409, null, duplicateEnrollmentMessage(error)));
    }

    throw error;
  } finally {
    await session.endSession();
  }
});

// =====================================================
// GET ALL ENROLLMENTS
// =====================================================

// FIX: this used to fetch EVERY matching enrollment with no limit at
// all — fine with a handful of students, but scales badly (and makes
// the admin list page slower to render) as enrollment history grows,
// since every promotion/repeat/transfer adds another document. Paginated
// now, same page/limit/pagination-object shape studentController.js's
// getAllStudents already uses, plus a text search across roll/admission/
// enrollment number and the linked user's name/email (same two-step
// "find matching Users first" pattern, since `student` refs User).
exports.getEnrollments = asyncHandler(async (req, res) => {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 100);

  const filter = {};

  if (req.query.student) filter.student = req.query.student;
  if (req.query.academicSession) filter.academicSession = req.query.academicSession;
  if (req.query.class) filter.class = req.query.class;
  if (req.query.section) filter.section = req.query.section;
  if (req.query.program) filter.program = req.query.program;
  if (req.query.status) filter.status = req.query.status;

  const search = String(req.query.search || "").trim();

  if (search) {
    const term = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(term, "i");

    const matchingUsers = await User.find({
      role: "STUDENT",
      $or: [{ name: regex }, { email: regex }],
    }).select("_id").lean();

    filter.$or = [
      { rollNumber: regex },
      { admissionNumber: regex },
      { enrollmentNumber: regex },
      { student: { $in: matchingUsers.map((u) => u._id) } },
    ];
  }

  const skip = (page - 1) * limit;

  const [enrollments, total] = await Promise.all([
    StudentEnrollment.find(filter)
      .populate(ENROLLMENT_POPULATE)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    StudentEnrollment.countDocuments(filter),
  ]);

  res.json(
    new ApiResponse(
      200,
      {
        enrollments,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasNextPage: page < Math.ceil(total / limit),
          hasPrevPage: page > 1,
        },
      },
      "Enrollments fetched successfully",
    ),
  );
});

// =====================================================
// GET STUDENT ENROLLMENTS
// =====================================================

exports.getStudentEnrollments = asyncHandler(async (req, res) => {
  const enrollments = await StudentEnrollment.find({ student: req.params.studentId })
    .populate(ENROLLMENT_POPULATE.filter((p) => p.path !== "student"))
    .sort({ createdAt: -1 });

  res.json(new ApiResponse(200, enrollments, "Student enrollments fetched successfully"));
});

// =====================================================
// GET ENROLLMENT BY ID
// =====================================================

exports.getEnrollmentById = asyncHandler(async (req, res) => {
  const enrollment = await StudentEnrollment.findById(req.params.id).populate(ENROLLMENT_POPULATE);

  if (!enrollment) {
    return res.status(404).json(new ApiResponse(404, null, "Enrollment not found"));
  }

  res.json(new ApiResponse(200, enrollment, "Enrollment fetched successfully"));
});

// =====================================================
// GET CLASS ENROLLMENTS
// =====================================================

exports.getClassEnrollments = asyncHandler(async (req, res) => {
  const { sessionId, classId } = req.params;

  const filter = {
    academicSession: sessionId,
    class: classId,
    status: "ACTIVE",
  };

  if (req.query.sectionId) filter.section = req.query.sectionId;

  const enrollments = await StudentEnrollment.find(filter)
    .populate("student", "name email")
    .populate("section", "name")
    .sort({ rollNumber: 1 });

  res.json(new ApiResponse(200, enrollments, "Class enrollments fetched successfully"));
});

// =====================================================
// UPDATE ENROLLMENT (non-structural fields only — class/section/
// program changes go through transferStudent so capacity + roll
// number + profile-sync rules are always applied together)
// =====================================================

exports.updateEnrollment = asyncHandler(async (req, res) => {
  const enrollment = await StudentEnrollment.findById(req.params.id);

  if (!enrollment) {
    return res.status(404).json(new ApiResponse(404, null, "Enrollment not found"));
  }

  const allowedFields = [
    "admissionNumber",
    "admissionDate",
    "notes",
    "academicPerformance",
    "documents",
  ];

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      enrollment[field] = req.body[field];
    }
  });

  await enrollment.save();

  res.json(new ApiResponse(200, enrollment, "Enrollment updated successfully"));
});

// =====================================================
// CHANGE STATUS — now syncs StudentProfile.status too
// =====================================================

exports.updateEnrollmentStatus = asyncHandler(async (req, res) => {
  const { status, reason } = req.body;

  const allowedStatuses = ["ACTIVE", "LEFT", "GRADUATED", "TRANSFERRED"];

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json(new ApiResponse(400, null, "Invalid enrollment status"));
  }

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const enrollment = await StudentEnrollment.findById(req.params.id).session(session);

    if (!enrollment) {
      await session.abortTransaction();
      return res.status(404).json(new ApiResponse(404, null, "Enrollment not found"));
    }

    enrollment.status = status;
    enrollment.statusChangeDate = new Date();
    enrollment.statusChangeReason = reason || null;

    await enrollment.save({ session });

    await syncProfileFromEnrollment(enrollment, { session });

    if (status === "LEFT" || status === "GRADUATED") {
      await User.findByIdAndUpdate(enrollment.student, { isActive: false }, { session });
    }

    if (status === "ACTIVE") {
      await User.findByIdAndUpdate(enrollment.student, { isActive: true }, { session });
    }

    await session.commitTransaction();

    res.json(new ApiResponse(200, enrollment, "Enrollment status updated successfully"));
  } catch (error) {
    if (session.inTransaction()) await session.abortTransaction();
    throw error;
  } finally {
    await session.endSession();
  }
});

// =====================================================
// TRANSFER STUDENT — now supports school<->school transfers with
// transaction + capacity check + auto roll number + profile sync.
// (College-to-college semester transfer can reuse this same shape;
// left out for now since nothing asked for it — say so if needed.)
// =====================================================

exports.transferStudent = asyncHandler(async (req, res) => {
  const { section, class: classId, rollNumber: manualRollNumber } = req.body;

  if (!classId) {
    return res.status(400).json(new ApiResponse(400, null, "Target class is required"));
  }

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const enrollment = await StudentEnrollment.findById(req.params.id).session(session);

    if (!enrollment) {
      await session.abortTransaction();
      return res.status(404).json(new ApiResponse(404, null, "Enrollment not found"));
    }

    if (enrollment.status !== "ACTIVE") {
      await session.abortTransaction();
      return res.status(400).json(new ApiResponse(400, null, "Only active students can be transferred"));
    }

    const newClass = await Class.findById(classId).session(session);

    if (!newClass) {
      await session.abortTransaction();
      return res.status(404).json(new ApiResponse(404, null, "Target class not found"));
    }

    const enrollmentSession = await AcademicSession.findById(enrollment.academicSession).session(session);

    if (
      newClass.school &&
      enrollmentSession?.school &&
      String(newClass.school) !== String(enrollmentSession.school)
    ) {
      await session.abortTransaction();
      return res.status(400).json(
        new ApiResponse(400, null, "Target class does not belong to this enrollment's academic session's school"),
      );
    }

    let newSection = null;

    if (newClass.hasSections) {
      if (!section) {
        await session.abortTransaction();
        return res.status(400).json(
          new ApiResponse(400, null, "Section is required — the target class has sections"),
        );
      }

      newSection = await Section.findById(section).session(session);

      if (!newSection) {
        await session.abortTransaction();
        return res.status(404).json(new ApiResponse(404, null, "Target section not found"));
      }

      if (newSection.class.toString() !== classId.toString()) {
        await session.abortTransaction();
        return res.status(400).json(new ApiResponse(400, null, "Section does not belong to selected class"));
      }

      if (newSection.capacity) {
        const currentStrength = await StudentEnrollment.countDocuments({
          section: newSection._id,
          academicSession: enrollment.academicSession,
          status: "ACTIVE",
          _id: { $ne: enrollment._id },
        }).session(session);

        if (currentStrength >= newSection.capacity) {
          await session.abortTransaction();
          return res.status(400).json(new ApiResponse(400, null, "Target section capacity is full"));
        }
      }
    } else if (section) {
      await session.abortTransaction();
      return res.status(400).json(
        new ApiResponse(400, null, "Target class does not have sections enabled; section must not be provided"),
      );
    }

    const rollNumber = manualRollNumber
      ? String(manualRollNumber).trim()
      : await generateRollNumber(
          { academicSession: enrollment.academicSession, class: classId, section: newSection?._id || null },
          session,
        );

    enrollment.class = classId;
    enrollment.section = newSection ? newSection._id : null;
    enrollment.program = null;
    enrollment.currentSemester = null;
    enrollment.rollNumber = rollNumber;

    await enrollment.save({ session });

    await syncProfileFromEnrollment(enrollment, { session });

    await session.commitTransaction();

    res.json(new ApiResponse(200, enrollment, "Student transferred successfully"));
  } catch (error) {
    if (session.inTransaction()) await session.abortTransaction();

    if (error?.code === 11000) {
      return res.status(409).json(new ApiResponse(409, null, duplicateEnrollmentMessage(error)));
    }

    throw error;
  } finally {
    await session.endSession();
  }
});

// =====================================================
// DELETE ENROLLMENT
// =====================================================

exports.deleteEnrollment = asyncHandler(async (req, res) => {
  const enrollment = await StudentEnrollment.findById(req.params.id);

  if (!enrollment) {
    return res.status(404).json(new ApiResponse(404, null, "Enrollment not found"));
  }

  if (enrollment.status === "ACTIVE") {
    return res.status(400).json(new ApiResponse(400, null, "Active enrollment cannot be deleted"));
  }

  await enrollment.deleteOne();

  res.json(new ApiResponse(200, null, "Enrollment deleted successfully"));
});