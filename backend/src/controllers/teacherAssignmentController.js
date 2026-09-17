const TeacherAssignment = require("../models/TeacherAssignment");
const Class = require("../models/Class");
const Section = require("../models/Section");
const AcademicSession = require("../models/AcademicSession");
const Program = require("../models/Program");
const User = require("../models/User");

const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");

/* =========================================================
   HELPERS
========================================================= */

const sendError = (res, status, message) => {
  return res.status(status).json(new ApiResponse(status, null, message));
};

const normalizeSubject = (subject) => {
  return typeof subject === "string" ? subject.trim() : "";
};

// Regex-special characters escaped before building a case-insensitive
// match — without this, a subject like "C++" or "A.B." could throw an
// invalid-regex error, or worse, act as an unintended wildcard pattern.
const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Case-insensitive exact match for a subject string — used for
// duplicate checks. NOTE: the underlying unique index on
// TeacherAssignment is still case-sensitive, so this closes the gap
// at the API layer (prevents "Math" + "math" both being created via
// this endpoint) but doesn't fully replace a collation-based index
// fix if data is ever written some other way.
const subjectExactCI = (subject) => ({
  $regex: `^${escapeRegex(subject)}$`,
  $options: "i",
});

/* =========================================================
   VALIDATE SCHOOL ASSIGNMENT
   (class + optional section + academic session)

   IMPORTANT — section is only required/allowed when the class
   actually has sections enabled (Class.hasSections). A class like
   "Class 12" with hasSections:false must be assignable WITHOUT a
   section — that's a first-class supported case, not an edge case.
========================================================= */

const validateSchoolAssignment = async ({
  classId,
  sectionId,
  academicSessionId,
}) => {
  const classData = await Class.findById(classId);

  if (!classData) {
    return { error: "Class not found" };
  }

  let section = null;

  if (classData.hasSections) {
    if (!sectionId) {
      return {
        error: "sectionId is required because this class has sections enabled",
      };
    }

    section = await Section.findOne({
      _id: sectionId,
      class: classId,
    });

    if (!section) {
      return { error: "Section does not belong to this class" };
    }
  } else if (sectionId) {
    return {
      error:
        "This class does not have sections enabled — sectionId must not be provided",
    };
  }

  const academicSession = await AcademicSession.findById(academicSessionId);

  if (!academicSession) {
    return { error: "Academic session not found" };
  }

  // FIX: Class and AcademicSession both carry a `school` reference now
  // (multi-school support) but nothing previously checked they agreed
  // — a class from School A could be assigned against School B's
  // academic session with no error.
  if (
    classData.school &&
    academicSession.school &&
    String(classData.school) !== String(academicSession.school)
  ) {
    return {
      error: "Class and academic session belong to different schools",
    };
  }

  return { classData, section, academicSession };
};

/* =========================================================
   ASSIGN TEACHER

   SCHOOL (class has sections):
   { teacherId, classId, sectionId, academicSessionId, subject, isClassTeacher }

   SCHOOL (class has NO sections):
   { teacherId, classId, academicSessionId, subject, isClassTeacher }
   (sectionId omitted entirely)

   COLLEGE:
   { teacherId, programId, academicSessionId, semester, subject }
========================================================= */

exports.assignTeacher = asyncHandler(async (req, res) => {
  const {
    teacherId,
    classId,
    sectionId,
    academicSessionId,
    programId,
    semester,
    subject,
    isClassTeacher,
  } = req.body;

  /* =======================================================
     BASIC VALIDATION
  ======================================================= */

  if (!teacherId) {
    return sendError(res, 400, "teacherId is required");
  }

  if (classId && programId) {
    return sendError(res, 400, "Provide either classId or programId, not both");
  }

  if (!classId && !programId) {
    return sendError(res, 400, "Either classId or programId is required");
  }

  /* =======================================================
     VALIDATE TEACHER
  ======================================================= */

  const teacher = await User.findById(teacherId).select(
    "_id name email role isActive",
  );

  if (!teacher) {
    return sendError(res, 404, "Teacher not found");
  }

  if (teacher.role !== "TEACHER") {
    return sendError(res, 400, "Selected user is not a TEACHER");
  }

  if (teacher.isActive === false) {
    return sendError(res, 400, "Teacher account is inactive");
  }

  const cleanSubject = normalizeSubject(subject);

  /* =======================================================
     SCHOOL ASSIGNMENT
  ======================================================= */

  if (classId) {
    if (!academicSessionId) {
      return sendError(
        res,
        400,
        "academicSessionId is required for school assignment",
      );
    }

    // FIX: sectionId requirement now depends on Class.hasSections —
    // previously this was unconditionally required, which made it
    // IMPOSSIBLE to ever assign a teacher to a non-sectioned class
    // (e.g. "Class 12" with no A/B split), even though the model was
    // explicitly designed to support that case.
    const validation = await validateSchoolAssignment({
      classId,
      sectionId,
      academicSessionId,
    });

    if (validation.error) {
      return sendError(res, 404, validation.error);
    }

    const { classData, section } = validation;

    // Actual section id to store/query with — null for non-sectioned
    // classes, matching the schema's `default: null` for `section`.
    const sectionIdForQuery = section ? section._id : null;

    /* =====================================================
       SUBJECT VALIDATION
    ===================================================== */

    if (!isClassTeacher && !cleanSubject) {
      return sendError(res, 400, "Subject is required for teacher assignment");
    }

    /* =====================================================
       DUPLICATE ASSIGNMENT
    ===================================================== */

    const existingAssignment = await TeacherAssignment.findOne({
      teacher: teacherId,
      class: classId,
      section: sectionIdForQuery,
      academicSession: academicSessionId,
      subject: subjectExactCI(cleanSubject),
      status: "ACTIVE",
    });

    if (existingAssignment) {
      return sendError(
        res,
        409,
        "Teacher is already assigned to this class, section and subject",
      );
    }

    /* =====================================================
       CLASS TEACHER — demote any existing one first
       (works the same whether section is null or set, since the
       unique index is keyed on class+section+session+isClassTeacher)
    ===================================================== */

    if (isClassTeacher) {
      await TeacherAssignment.updateMany(
        {
          class: classId,
          section: sectionIdForQuery,
          academicSession: academicSessionId,
          isClassTeacher: true,
          status: "ACTIVE",
        },
        { $set: { isClassTeacher: false } },
      );
    }

    /* =====================================================
       CREATE ASSIGNMENT
    ===================================================== */

    const newAssignment = await TeacherAssignment.create({
      teacher: teacherId,

      class: classId,
      section: sectionIdForQuery,
      academicSession: academicSessionId,

      program: null,
      semester: null,

      subject: cleanSubject,

      isClassTeacher: Boolean(isClassTeacher),

      status: "ACTIVE",

      assignedBy: req.user?._id || null,
    });

    /* =====================================================
       SYNC CLASS-TEACHER FLAG ONTO SECTION OR CLASS
       (FIX: previously checked `section.schema.path("classTeacher")`,
       but Section's field is actually named `sectionTeacher` — that
       check was always false, so this sync silently never ran.
       Now correctly writes to Section.sectionTeacher when the class
       has sections, or Class.classTeacher when it doesn't — mirroring
       classController's own rule that classTeacher only applies to
       non-sectioned classes.)
    ===================================================== */

    if (isClassTeacher) {
      if (section) {
        section.sectionTeacher = teacherId;
        await section.save();
      } else {
        classData.classTeacher = teacherId;
        await classData.save();
      }
    }

    /* =====================================================
       POPULATE RESPONSE
    ===================================================== */

    const populatedAssignment = await TeacherAssignment.findById(
      newAssignment._id,
    )
      .populate("teacher", "name email")
      .populate("class", "className hasSections")
      .populate("section", "name status")
      .populate("academicSession", "code displayName startDate endDate")
      .populate("assignedBy", "name email");

    return res
      .status(201)
      .json(
        new ApiResponse(
          201,
          populatedAssignment,
          "Teacher assigned successfully",
        ),
      );
  }

  /* =======================================================
     COLLEGE ASSIGNMENT
  ======================================================= */

  const program = await Program.findById(programId);

  if (!program) {
    return sendError(res, 404, "Program not found");
  }

  if (!academicSessionId) {
    return sendError(res, 400, "academicSessionId is required");
  }

  const academicSession = await AcademicSession.findById(academicSessionId);

  if (!academicSession) {
    return sendError(res, 404, "Academic session not found");
  }

  // Cross-school check for college path too, when Program carries a
  // school reference.
  if (
    program.school &&
    academicSession.school &&
    String(program.school) !== String(academicSession.school)
  ) {
    return sendError(
      res,
      400,
      "Program and academic session belong to different schools",
    );
  }

  const numericSemester = Number(semester);

  if (!Number.isInteger(numericSemester) || numericSemester < 1) {
    return sendError(
      res,
      400,
      "Valid semester is required for college assignment",
    );
  }

  if (!cleanSubject) {
    return sendError(res, 400, "Subject is required for college assignment");
  }

  const existingAssignment = await TeacherAssignment.findOne({
    teacher: teacherId,
    program: programId,
    semester: numericSemester,
    academicSession: academicSessionId,
    subject: subjectExactCI(cleanSubject),
    status: "ACTIVE",
  });

  if (existingAssignment) {
    return sendError(
      res,
      409,
      "Teacher is already assigned to this program, semester and subject",
    );
  }

  const newAssignment = await TeacherAssignment.create({
    teacher: teacherId,

    class: null,
    section: null,

    academicSession: academicSessionId,

    program: programId,
    semester: numericSemester,

    subject: cleanSubject,

    isClassTeacher: false,

    status: "ACTIVE",

    assignedBy: req.user?._id || null,
  });

  const populatedAssignment = await TeacherAssignment.findById(
    newAssignment._id,
  )
    .populate("teacher", "name email")
    .populate("program", "name code")
    .populate("academicSession", "code displayName startDate endDate")
    .populate("assignedBy", "name email");

  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        populatedAssignment,
        "Teacher assigned successfully",
      ),
    );
});

/* =========================================================
   GET MY ASSIGNMENTS — TEACHER ONLY
========================================================= */

exports.getMyAssignments = asyncHandler(async (req, res) => {
  const assignments = await TeacherAssignment.find({
    teacher: req.user._id,
    status: "ACTIVE",
  })
    .populate("class", "className hasSections")
    .populate("section", "name status")
    .populate("academicSession", "code displayName startDate endDate")
    .populate("program", "name code")
    .sort({ createdAt: -1 });

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        assignments,
        "Assigned classes/programs fetched successfully",
      ),
    );
});

/* =========================================================
   GET ALL ASSIGNMENTS

   Query: ?classId= &sectionId= &academicSessionId= &programId=
          &teacherId= &status= &semester= &subject=
========================================================= */

exports.getAllAssignments = asyncHandler(async (req, res) => {
  const {
    classId,
    sectionId,
    academicSessionId,
    programId,
    teacherId,
    status,
    semester,
    subject,
  } = req.query;

  const query = {};

  query.status = status || "ACTIVE";

  if (classId) query.class = classId;
  if (sectionId) query.section = sectionId;
  if (academicSessionId) query.academicSession = academicSessionId;
  if (programId) query.program = programId;
  if (teacherId) query.teacher = teacherId;

  if (semester !== undefined && semester !== "") {
    const numericSemester = Number(semester);

    if (!Number.isInteger(numericSemester) || numericSemester < 1) {
      return sendError(res, 400, "Invalid semester filter");
    }

    query.semester = numericSemester;
  }

  if (subject) {
    // FIX: previously used the raw user input directly as a regex
    // pattern — an unescaped input like "C++" would throw an invalid
    // regex error, and regex metacharacters could produce unintended
    // matches. Now escaped before building the pattern.
    query.subject = {
      $regex: escapeRegex(String(subject).trim()),
      $options: "i",
    };
  }

  const assignments = await TeacherAssignment.find(query)
    .populate("teacher", "name email role")
    .populate("class", "className hasSections")
    .populate("section", "name status")
    .populate("academicSession", "code displayName startDate endDate")
    .populate("program", "name code")
    .populate("assignedBy", "name email")
    .sort({ createdAt: -1 });

  return res
    .status(200)
    .json(
      new ApiResponse(200, assignments, "Assignments fetched successfully"),
    );
});

/* =========================================================
   REMOVE / DEACTIVATE ASSIGNMENT
========================================================= */

exports.removeAssignment = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!id) {
    return sendError(res, 400, "Assignment id is required");
  }

  const assignment = await TeacherAssignment.findById(id);

  if (!assignment) {
    return sendError(res, 404, "Assignment not found");
  }

  if (assignment.status === "INACTIVE") {
    return sendError(res, 400, "Assignment is already inactive");
  }

  assignment.status = "INACTIVE";
  await assignment.save();

  /* =======================================================
     CLEAR CLASS-TEACHER SYNC
     FIX: same field-name bug as assignTeacher — this now correctly
     clears Section.sectionTeacher when the assignment had a section,
     or Class.classTeacher when it didn't (non-sectioned class).
  ======================================================= */

  if (assignment.isClassTeacher) {
    if (assignment.section) {
      const section = await Section.findById(assignment.section);

      if (
        section &&
        section.sectionTeacher &&
        String(section.sectionTeacher) === String(assignment.teacher)
      ) {
        section.sectionTeacher = null;
        await section.save();
      }
    } else if (assignment.class) {
      const classData = await Class.findById(assignment.class);

      if (
        classData &&
        classData.classTeacher &&
        String(classData.classTeacher) === String(assignment.teacher)
      ) {
        classData.classTeacher = null;
        await classData.save();
      }
    }
  }

  const populatedAssignment = await TeacherAssignment.findById(assignment._id)
    .populate("teacher", "name email")
    .populate("class", "className hasSections")
    .populate("section", "name status")
    .populate("academicSession", "code displayName startDate endDate")
    .populate("program", "name code")
    .populate("assignedBy", "name email");

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        populatedAssignment,
        "Assignment deactivated successfully",
      ),
    );
});

/* =========================================================
   UPDATE ASSIGNMENT

   FIX: previously this endpoint ONLY handled the school
   (class+section) path and unconditionally required classId +
   sectionId — a college (program-based) assignment could be created
   via assignTeacher but could never be updated here. Now mirrors
   assignTeacher's branching (school vs college), and within the
   school branch, sectionId is optional exactly like create.
========================================================= */

exports.updateAssignment = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const {
    teacherId,
    classId,
    sectionId,
    academicSessionId,
    programId,
    semester,
    subject,
    isClassTeacher,
  } = req.body;

  if (!teacherId) {
    return sendError(res, 400, "teacherId is required");
  }

  if (classId && programId) {
    return sendError(res, 400, "Provide either classId or programId, not both");
  }

  if (!classId && !programId) {
    return sendError(res, 400, "Either classId or programId is required");
  }

  const assignment = await TeacherAssignment.findById(id);

  if (!assignment) {
    return sendError(res, 404, "Assignment not found");
  }

  const teacher = await User.findById(teacherId);

  if (!teacher || teacher.role !== "TEACHER") {
    return sendError(res, 400, "Invalid teacher");
  }

  if (teacher.isActive === false) {
    return sendError(res, 400, "Teacher account is inactive");
  }

  // Snapshot of the OLD sync target, so we can clear it if the
  // assignment is moved to a different class/section or teacher, or
  // stops being a class-teacher assignment altogether.
  const wasClassTeacher = assignment.isClassTeacher;
  const oldSection = assignment.section;
  const oldClass = assignment.class;
  const oldTeacher = assignment.teacher;

  const clearOldSync = async () => {
    if (!wasClassTeacher) return;

    if (oldSection) {
      const section = await Section.findById(oldSection);
      if (
        section &&
        section.sectionTeacher &&
        String(section.sectionTeacher) === String(oldTeacher)
      ) {
        section.sectionTeacher = null;
        await section.save();
      }
    } else if (oldClass) {
      const classData = await Class.findById(oldClass);
      if (
        classData &&
        classData.classTeacher &&
        String(classData.classTeacher) === String(oldTeacher)
      ) {
        classData.classTeacher = null;
        await classData.save();
      }
    }
  };

  const cleanSubject = normalizeSubject(subject);

  /* =======================================================
     SCHOOL UPDATE PATH
  ======================================================= */

  if (classId) {
    if (!academicSessionId) {
      return sendError(res, 400, "academicSessionId is required");
    }

    const validation = await validateSchoolAssignment({
      classId,
      sectionId,
      academicSessionId,
    });

    if (validation.error) {
      return sendError(res, 404, validation.error);
    }

    const { classData, section } = validation;
    const sectionIdForQuery = section ? section._id : null;

    if (!isClassTeacher && !cleanSubject) {
      return sendError(res, 400, "Subject is required");
    }

    const duplicate = await TeacherAssignment.findOne({
      _id: { $ne: id },
      teacher: teacherId,
      class: classId,
      section: sectionIdForQuery,
      academicSession: academicSessionId,
      subject: subjectExactCI(cleanSubject),
      status: "ACTIVE",
    });

    if (duplicate) {
      return sendError(
        res,
        409,
        "Teacher is already assigned to this class, section and subject",
      );
    }

    if (isClassTeacher) {
      await TeacherAssignment.updateMany(
        {
          class: classId,
          section: sectionIdForQuery,
          academicSession: academicSessionId,
          isClassTeacher: true,
          status: "ACTIVE",
          _id: { $ne: id },
        },
        { $set: { isClassTeacher: false } },
      );
    }

    // Clear any stale sync from before this update, THEN apply.
    await clearOldSync();

    assignment.teacher = teacherId;
    assignment.class = classId;
    assignment.section = sectionIdForQuery;
    assignment.academicSession = academicSessionId;
    assignment.program = null;
    assignment.semester = null;
    assignment.subject = cleanSubject;
    assignment.isClassTeacher = Boolean(isClassTeacher);

    await assignment.save();

    if (isClassTeacher) {
      if (section) {
        section.sectionTeacher = teacherId;
        await section.save();
      } else {
        classData.classTeacher = teacherId;
        await classData.save();
      }
    }

    const populated = await TeacherAssignment.findById(id)
      .populate("teacher", "name email")
      .populate("class", "className hasSections")
      .populate("section", "name status")
      .populate("academicSession", "code displayName startDate endDate")
      .populate("assignedBy", "name email");

    return res
      .status(200)
      .json(new ApiResponse(200, populated, "Assignment updated successfully"));
  }

  /* =======================================================
     COLLEGE UPDATE PATH
  ======================================================= */

  const program = await Program.findById(programId);

  if (!program) {
    return sendError(res, 404, "Program not found");
  }

  if (!academicSessionId) {
    return sendError(res, 400, "academicSessionId is required");
  }

  const academicSession = await AcademicSession.findById(academicSessionId);

  if (!academicSession) {
    return sendError(res, 404, "Academic session not found");
  }

  const numericSemester = Number(semester);

  if (!Number.isInteger(numericSemester) || numericSemester < 1) {
    return sendError(
      res,
      400,
      "Valid semester is required for college assignment",
    );
  }

  if (!cleanSubject) {
    return sendError(res, 400, "Subject is required");
  }

  const duplicate = await TeacherAssignment.findOne({
    _id: { $ne: id },
    teacher: teacherId,
    program: programId,
    semester: numericSemester,
    academicSession: academicSessionId,
    subject: subjectExactCI(cleanSubject),
    status: "ACTIVE",
  });

  if (duplicate) {
    return sendError(
      res,
      409,
      "Teacher is already assigned to this program, semester and subject",
    );
  }

  // College assignments are never class-teacher assignments — clear
  // any old sync unconditionally (covers the case of switching a
  // school assignment into a college one).
  await clearOldSync();

  assignment.teacher = teacherId;
  assignment.class = null;
  assignment.section = null;
  assignment.academicSession = academicSessionId;
  assignment.program = programId;
  assignment.semester = numericSemester;
  assignment.subject = cleanSubject;
  assignment.isClassTeacher = false;

  await assignment.save();

  const populated = await TeacherAssignment.findById(id)
    .populate("teacher", "name email")
    .populate("program", "name code")
    .populate("academicSession", "code displayName startDate endDate")
    .populate("assignedBy", "name email");

  return res
    .status(200)
    .json(new ApiResponse(200, populated, "Assignment updated successfully"));
});
