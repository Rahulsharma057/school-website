const mongoose = require("mongoose");

const Class = require("../models/Class");
const Section = require("../models/Section");
const School = require("../models/School");
const StudentEnrollment = require("../models/StudentEnrollment");
const TeacherAssignment = require("../models/TeacherAssignment");

const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");
const syncClassTeacherAssignment = require("../utils/syncClassTeacherAssignment");

/* =========================================================
   CREATE CLASS
========================================================= */

exports.createClass = asyncHandler(async (req, res) => {
  const {
    school,
    className,
    hasSections = false,
    classTeacher = null,
  } = req.body;

  /* =======================================================
     SCHOOL
  ======================================================= */

  if (!school) {
    return res.status(400).json(
      new ApiResponse(400, null, "school is required")
    );
  }

  if (!mongoose.Types.ObjectId.isValid(school)) {
    return res.status(400).json(
      new ApiResponse(400, null, "Invalid school ID")
    );
  }

  // FIX: previously only the ObjectId FORMAT was validated — a
  // well-formed but non-existent school id would still let a class
  // get created against it (a phantom reference, same class of bug
  // that academicSessionController already guards against for its
  // own `school` field).
  const schoolExists = await School.findById(school);

  if (!schoolExists) {
    return res.status(404).json(
      new ApiResponse(404, null, "School not found")
    );
  }

  /* =======================================================
     CLASS NAME
  ======================================================= */

  if (!className || !String(className).trim()) {
    return res.status(400).json(
      new ApiResponse(400, null, "className is required")
    );
  }

  const cleanClassName = String(className).trim();

  /* =======================================================
     HAS SECTIONS
  ======================================================= */

  const sectionsEnabled = Boolean(hasSections);

  /* =======================================================
     CLASS TEACHER
     Only allowed when hasSections = false — sectioned classes get
     their teacher assigned at the Section level instead.
  ======================================================= */

  if (sectionsEnabled && classTeacher) {
    return res.status(400).json(
      new ApiResponse(
        400,
        null,
        "Class teacher cannot be assigned when sections are enabled"
      )
    );
  }

  if (classTeacher) {
    if (!mongoose.Types.ObjectId.isValid(classTeacher)) {
      return res.status(400).json(
        new ApiResponse(400, null, "Invalid classTeacher ID")
      );
    }

    const teacher = await mongoose.model("User").findOne({
      _id: classTeacher,
      role: "TEACHER",
      isActive: { $ne: false },
    });

    if (!teacher) {
      return res.status(400).json(
        new ApiResponse(400, null, "Invalid or inactive class teacher")
      );
    }
  }

  /* =======================================================
     DUPLICATE CLASS
  ======================================================= */

  const existing = await Class.findOne({
    school,
    className: cleanClassName,
  });

  if (existing) {
    return res.status(400).json(
      new ApiResponse(
        400,
        null,
        "This class already exists for this school"
      )
    );
  }

  /* =======================================================
     CREATE
  ======================================================= */

  try {
    const newClass = await Class.create({
      school,
      className: cleanClassName,

      hasSections: sectionsEnabled,

      sections: [],

      classTeacher: sectionsEnabled ? null : classTeacher || null,
    });

    if (!sectionsEnabled && classTeacher) {
      await syncClassTeacherAssignment({
        classId: newClass._id,
        sectionId: null,
        teacherId: classTeacher,
        assignedBy: req.user?._id || null,
      });
    }

    return res.status(201).json(
      new ApiResponse(201, newClass, "Class created successfully")
    );
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json(
        new ApiResponse(
          409,
          null,
          "This class already exists for this school"
        )
      );
    }

    throw error;
  }
});

/* =========================================================
   GET ALL CLASSES
   Optional: /classes?school=<schoolId>
========================================================= */

exports.getAllClasses = asyncHandler(async (req, res) => {
  const filter = {};

  if (req.query.school) {
    if (!mongoose.Types.ObjectId.isValid(req.query.school)) {
      return res.status(400).json(
        new ApiResponse(400, null, "Invalid school ID")
      );
    }

    filter.school = req.query.school;
  }

  if (req.query.status) {
    filter.status = req.query.status;
  }

  const classes = await Class.find(filter)
    .populate("classTeacher", "name email role")
    .populate("sections", "name capacity status sectionTeacher")
    .sort({ className: 1 });

  return res.status(200).json(
    new ApiResponse(200, classes, "Classes fetched successfully")
  );
});

/* =========================================================
   GET SINGLE CLASS
========================================================= */

exports.getClassById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json(
      new ApiResponse(400, null, "Invalid class ID")
    );
  }

  const classData = await Class.findById(id)
    .populate("classTeacher", "name email role")
    .populate({
      path: "sections",
      select: "name capacity status sectionTeacher",
      populate: { path: "sectionTeacher", select: "name email role" },
    });

  if (!classData) {
    return res.status(404).json(
      new ApiResponse(404, null, "Class not found")
    );
  }

  return res.status(200).json(
    new ApiResponse(200, classData, "Class fetched successfully")
  );
});

/* =========================================================
   UPDATE CLASS

   false -> false : no-op
   true  -> true  : no-op
   false -> true  : only if no classTeacher is currently assigned
                     (returns 400 otherwise — see FIX below)
   true  -> false : only if no sections exist
========================================================= */

exports.updateClass = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { className, hasSections, classTeacher, status } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json(
      new ApiResponse(400, null, "Invalid class ID")
    );
  }

  const classData = await Class.findById(id);

  if (!classData) {
    return res.status(404).json(
      new ApiResponse(404, null, "Class not found")
    );
  }

  /* =======================================================
     CLASS NAME
  ======================================================= */

  if (className !== undefined) {
    const cleanClassName = String(className).trim();

    if (!cleanClassName) {
      return res.status(400).json(
        new ApiResponse(400, null, "className cannot be empty")
      );
    }

    const duplicate = await Class.findOne({
      school: classData.school,
      className: cleanClassName,
      _id: { $ne: id },
    });

    if (duplicate) {
      return res.status(400).json(
        new ApiResponse(
          400,
          null,
          "This class already exists for this school"
        )
      );
    }

    classData.className = cleanClassName;
  }

  /* =======================================================
     DETERMINE NEW SECTION STATE
  ======================================================= */

  const newHasSections =
    hasSections !== undefined
      ? Boolean(hasSections)
      : Boolean(classData.hasSections);

  /* =======================================================
     FALSE -> TRUE
     FIX: this used to silently set classTeacher to null, even
     though the function's own docstring says this transition should
     only be "allowed" (implying: rejected otherwise) when no
     classTeacher is assigned. Silently discarding data on an update
     call is a foot-gun — an admin could lose a teacher assignment
     without realizing it. Now it returns a clear 400 instead, and the
     admin must explicitly clear classTeacher first (or do it in the
     same request by also sending classTeacher: null).
  ======================================================= */

  let classTeacherChanged = false;

  if (newHasSections && !classData.hasSections) {
    const removingTeacherInSameRequest =
      classTeacher !== undefined && !classTeacher;

    if (classData.classTeacher && !removingTeacherInSameRequest) {
      return res.status(400).json(
        new ApiResponse(
          400,
          null,
          "Cannot enable sections while a class teacher is assigned. Remove the class teacher first (or set classTeacher: null in this same request)."
        )
      );
    }

    if (classData.classTeacher) {
      classTeacherChanged = true;
    }

    classData.hasSections = true;
    classData.classTeacher = null;
  }

  /* =======================================================
     TRUE -> FALSE
     Cannot disable sections while sections actually exist.
  ======================================================= */

  if (!newHasSections && classData.hasSections) {
    const sectionCount = await Section.countDocuments({ class: id });

    if (sectionCount > 0) {
      return res.status(400).json(
        new ApiResponse(
          400,
          null,
          "Cannot disable sections because this class already has sections. Delete all sections first."
        )
      );
    }

    classData.hasSections = false;
    classData.sections = [];
  }

  /* =======================================================
     CLASS TEACHER
  ======================================================= */

  if (classTeacher !== undefined) {
    if (newHasSections && classTeacher) {
      return res.status(400).json(
        new ApiResponse(
          400,
          null,
          "Class teacher cannot be assigned when sections are enabled"
        )
      );
    }

    if (classTeacher) {
      if (!mongoose.Types.ObjectId.isValid(classTeacher)) {
        return res.status(400).json(
          new ApiResponse(400, null, "Invalid classTeacher ID")
        );
      }

      const teacher = await mongoose.model("User").findOne({
        _id: classTeacher,
        role: "TEACHER",
        isActive: { $ne: false },
      });

      if (!teacher) {
        return res.status(400).json(
          new ApiResponse(
            400,
            null,
            "Invalid or inactive class teacher"
          )
        );
      }

      classData.classTeacher = classTeacher;
    } else {
      classData.classTeacher = null;
    }

    classTeacherChanged = true;
  }

  /* =======================================================
     STATUS
  ======================================================= */

  if (status !== undefined) {
    if (!["ACTIVE", "INACTIVE"].includes(status)) {
      return res.status(400).json(
        new ApiResponse(400, null, "Invalid class status")
      );
    }

    classData.status = status;
  }

  /* =======================================================
     SAVE
  ======================================================= */

  try {
    await classData.save();
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json(
        new ApiResponse(
          409,
          null,
          "This class already exists for this school"
        )
      );
    }

    throw error;
  }

  if (classTeacherChanged) {
    await syncClassTeacherAssignment({
      classId: classData._id,
      sectionId: null,
      teacherId: classData.classTeacher || null,
      assignedBy: req.user?._id || null,
    });
  }

  const updatedClass = await Class.findById(classData._id)
    .populate("classTeacher", "name email role")
    .populate({
      path: "sections",
      select: "name capacity status sectionTeacher",
      populate: { path: "sectionTeacher", select: "name email role" },
    });

  return res.status(200).json(
    new ApiResponse(200, updatedClass, "Class updated successfully")
  );
});

/* =========================================================
   DELETE CLASS
========================================================= */

exports.deleteClass = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json(
      new ApiResponse(400, null, "Invalid class ID")
    );
  }

  const classData = await Class.findById(id);

  if (!classData) {
    return res.status(404).json(
      new ApiResponse(404, null, "Class not found")
    );
  }

  const enrollmentCount = await StudentEnrollment.countDocuments({
    class: id,
    status: "ACTIVE",
  });

  if (enrollmentCount > 0) {
    return res.status(400).json(
      new ApiResponse(
        400,
        null,
        "Cannot delete class because active students are enrolled"
      )
    );
  }

  const sectionCount = await Section.countDocuments({ class: id });

  if (sectionCount > 0) {
    return res.status(400).json(
      new ApiResponse(
        400,
        null,
        "Cannot delete class because sections are attached to it. Delete sections first."
      )
    );
  }

  const assignmentCount = await TeacherAssignment.countDocuments({
    class: id,
    status: "ACTIVE",
  });

  if (assignmentCount > 0) {
    return res.status(400).json(
      new ApiResponse(
        400,
        null,
        "Cannot delete class because teachers are actively assigned to it"
      )
    );
  }

  await classData.deleteOne();

  return res.status(200).json(
    new ApiResponse(200, null, "Class deleted successfully")
  );
});