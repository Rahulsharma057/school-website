const mongoose = require("mongoose");

const Section = require("../models/Section");
const Class = require("../models/Class");
const User = require("../models/User");
const StudentEnrollment = require("../models/StudentEnrollment");
const TeacherAssignment = require("../models/TeacherAssignment");

const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");
const syncClassTeacherAssignment = require("../utils/syncClassTeacherAssignment");

// ======================================================
// VALIDATE SECTION TEACHER
// ======================================================

async function validateSectionTeacher(sectionTeacherId) {
  if (!sectionTeacherId) {
    return null;
  }

  if (!mongoose.Types.ObjectId.isValid(sectionTeacherId)) {
    return "Invalid sectionTeacher ID";
  }

  const teacher = await User.findOne({
    _id: sectionTeacherId,
    role: "TEACHER",
    isActive: { $ne: false },
  });

  if (!teacher) {
    return "sectionTeacher must be an existing, active user with role TEACHER";
  }

  return null;
}

// FIX: extracted so createSection can use the exact same rule
// updateSection already enforced — previously createSection accepted
// `capacity` completely unvalidated, so a non-numeric or negative
// value would either silently pass through or blow up as a raw
// Mongoose CastError (500) instead of a clean 400.
function validateCapacity(capacity) {
  if (capacity === undefined) {
    return { value: undefined, error: null };
  }

  const numericCapacity = Number(capacity);

  if (!Number.isInteger(numericCapacity) || numericCapacity < 1) {
    return {
      value: null,
      error: "capacity must be a positive number",
    };
  }

  return { value: numericCapacity, error: null };
}

// ======================================================
// CREATE SECTION
//
// IMPORTANT: Class.hasSections must be TRUE. If a class was created
// with hasSections: false, section creation is blocked for it — that
// class is intentionally meant to use Class.classTeacher directly
// instead (see classController).
// ======================================================

exports.createSection = asyncHandler(async (req, res) => {
  const { class: classId, name, capacity, sectionTeacher } = req.body;

  if (!classId) {
    return res.status(400).json(
      new ApiResponse(400, null, "Class is required")
    );
  }

  if (!mongoose.Types.ObjectId.isValid(classId)) {
    return res.status(400).json(
      new ApiResponse(400, null, "Invalid class ID")
    );
  }

  if (!name || !String(name).trim()) {
    return res.status(400).json(
      new ApiResponse(400, null, "Section name is required")
    );
  }

  // FIX: capacity is now validated up front, same rule as
  // updateSection, instead of being passed straight to Section.create()
  // unchecked.
  const { value: numericCapacity, error: capacityError } =
    validateCapacity(capacity);

  if (capacityError) {
    return res.status(400).json(
      new ApiResponse(400, null, capacityError)
    );
  }

  const classData = await Class.findById(classId);

  if (!classData) {
    return res.status(404).json(
      new ApiResponse(404, null, "Class not found")
    );
  }

  if (!classData.hasSections) {
    return res.status(400).json(
      new ApiResponse(
        400,
        null,
        `Sections are not enabled for class ${classData.className}`
      )
    );
  }

  if (sectionTeacher) {
    const teacherError = await validateSectionTeacher(sectionTeacher);

    if (teacherError) {
      return res.status(400).json(
        new ApiResponse(400, null, teacherError)
      );
    }
  }

  const cleanName = String(name).trim().toUpperCase();

  const existing = await Section.findOne({
    class: classId,
    name: cleanName,
  });

  if (existing) {
    return res.status(400).json(
      new ApiResponse(
        400,
        null,
        "This section already exists in this class"
      )
    );
  }

  let section;

  try {
    section = await Section.create({
      class: classId,
      name: cleanName,
      // numericCapacity is undefined when not provided, so the
      // schema's own `default: 40` still applies in that case.
      capacity: numericCapacity,
      sectionTeacher: sectionTeacher || null,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json(
        new ApiResponse(
          409,
          null,
          "This section already exists in this class"
        )
      );
    }

    throw error;
  }

  await Class.findByIdAndUpdate(classId, {
    $addToSet: { sections: section._id },
  });

  if (sectionTeacher) {
    await syncClassTeacherAssignment({
      classId,
      sectionId: section._id,
      teacherId: sectionTeacher,
      assignedBy: req.user?._id || null,
    });
  }

  const populatedSection = await Section.findById(section._id)
    .populate("class", "className hasSections")
    .populate("sectionTeacher", "name email");

  return res.status(201).json(
    new ApiResponse(
      201,
      populatedSection,
      "Section created successfully"
    )
  );
});

// ======================================================
// GET ALL SECTIONS
// Optional: /sections?classId=  /sections?status=ACTIVE
// ======================================================

exports.getAllSections = asyncHandler(async (req, res) => {
  const filter = {};

  if (req.query.classId) {
    if (!mongoose.Types.ObjectId.isValid(req.query.classId)) {
      return res.status(400).json(
        new ApiResponse(400, null, "Invalid class ID")
      );
    }

    filter.class = req.query.classId;
  }

  if (req.query.status) {
    if (!["ACTIVE", "INACTIVE"].includes(req.query.status)) {
      return res.status(400).json(
        new ApiResponse(400, null, "Invalid section status")
      );
    }

    filter.status = req.query.status;
  }

  const sections = await Section.find(filter)
    .populate("class", "className hasSections")
    .populate("sectionTeacher", "name email")
    .sort({ name: 1 });

  return res.status(200).json(
    new ApiResponse(200, sections, "Sections fetched successfully")
  );
});

// ======================================================
// GET SECTIONS BY CLASS
// ======================================================

exports.getSectionsByClass = asyncHandler(async (req, res) => {
  const { classId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(classId)) {
    return res.status(400).json(
      new ApiResponse(400, null, "Invalid class ID")
    );
  }

  const classData = await Class.findById(classId);

  if (!classData) {
    return res.status(404).json(
      new ApiResponse(404, null, "Class not found")
    );
  }

  if (!classData.hasSections) {
    return res.status(200).json(
      new ApiResponse(200, [], "This class does not have sections")
    );
  }

  const sections = await Section.find({
    class: classId,
    status: "ACTIVE",
  })
    .populate("sectionTeacher", "name email")
    .sort({ name: 1 });

  return res.status(200).json(
    new ApiResponse(200, sections, "Class sections fetched successfully")
  );
});

// ======================================================
// GET SINGLE SECTION
// ======================================================

exports.getSectionById = asyncHandler(async (req, res) => {
  const sectionId = req.params.id;

  if (!mongoose.Types.ObjectId.isValid(sectionId)) {
    return res.status(400).json(
      new ApiResponse(400, null, "Invalid section ID")
    );
  }

  const section = await Section.findById(sectionId)
    .populate("class", "className hasSections")
    .populate("sectionTeacher", "name email");

  if (!section) {
    return res.status(404).json(
      new ApiResponse(404, null, "Section not found")
    );
  }

  return res.status(200).json(
    new ApiResponse(200, section, "Section fetched successfully")
  );
});

// ======================================================
// UPDATE SECTION
// Can update: name, capacity, status, sectionTeacher
// ======================================================

exports.updateSection = asyncHandler(async (req, res) => {
  const sectionId = req.params.id;

  const { name, capacity, status, sectionTeacher } = req.body;

  if (!mongoose.Types.ObjectId.isValid(sectionId)) {
    return res.status(400).json(
      new ApiResponse(400, null, "Invalid section ID")
    );
  }

  const section = await Section.findById(sectionId);

  if (!section) {
    return res.status(404).json(
      new ApiResponse(404, null, "Section not found")
    );
  }

  const classData = await Class.findById(section.class);

  if (!classData) {
    return res.status(404).json(
      new ApiResponse(404, null, "Parent class not found")
    );
  }

  if (!classData.hasSections) {
    return res.status(400).json(
      new ApiResponse(
        400,
        null,
        "Sections are disabled for this class"
      )
    );
  }

  if (name !== undefined) {
    const normalizedName = String(name).trim().toUpperCase();

    if (!normalizedName) {
      return res.status(400).json(
        new ApiResponse(400, null, "Section name cannot be empty")
      );
    }

    const existing = await Section.findOne({
      class: section.class,
      name: normalizedName,
      _id: { $ne: section._id },
    });

    if (existing) {
      return res.status(400).json(
        new ApiResponse(
          400,
          null,
          "This section already exists in this class"
        )
      );
    }

    section.name = normalizedName;
  }

  if (capacity !== undefined) {
    const { value: numericCapacity, error: capacityError } =
      validateCapacity(capacity);

    if (capacityError) {
      return res.status(400).json(
        new ApiResponse(400, null, capacityError)
      );
    }

    section.capacity = numericCapacity;
  }

  if (status !== undefined) {
    if (!["ACTIVE", "INACTIVE"].includes(status)) {
      return res.status(400).json(
        new ApiResponse(400, null, "Invalid section status")
      );
    }

    section.status = status;
  }

  let sectionTeacherChanged = false;

  if (sectionTeacher !== undefined) {
    if (sectionTeacher) {
      const teacherError = await validateSectionTeacher(sectionTeacher);

      if (teacherError) {
        return res.status(400).json(
          new ApiResponse(400, null, teacherError)
        );
      }
    }

    section.sectionTeacher = sectionTeacher || null;
    sectionTeacherChanged = true;
  }

  try {
    await section.save();
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json(
        new ApiResponse(
          409,
          null,
          "This section already exists in this class"
        )
      );
    }

    throw error;
  }

  if (sectionTeacherChanged) {
    await syncClassTeacherAssignment({
      classId: section.class,
      sectionId: section._id,
      teacherId: section.sectionTeacher || null,
      assignedBy: req.user?._id || null,
    });
  }

  const updatedSection = await Section.findById(section._id)
    .populate("class", "className hasSections")
    .populate("sectionTeacher", "name email");

  return res.status(200).json(
    new ApiResponse(200, updatedSection, "Section updated successfully")
  );
});

// ======================================================
// DELETE SECTION
// Cannot delete if active students enrolled or active teacher
// assignment exists. Class.sections is kept in sync on delete.
// ======================================================

exports.deleteSection = asyncHandler(async (req, res) => {
  const sectionId = req.params.id;

  if (!mongoose.Types.ObjectId.isValid(sectionId)) {
    return res.status(400).json(
      new ApiResponse(400, null, "Invalid section ID")
    );
  }

  const section = await Section.findById(sectionId);

  if (!section) {
    return res.status(404).json(
      new ApiResponse(404, null, "Section not found")
    );
  }

  const enrollmentCount = await StudentEnrollment.countDocuments({
    section: section._id,
    status: "ACTIVE",
  });

  if (enrollmentCount > 0) {
    return res.status(400).json(
      new ApiResponse(
        400,
        null,
        "Cannot delete section because active students are enrolled in it"
      )
    );
  }

  const assignmentCount = await TeacherAssignment.countDocuments({
    section: section._id,
    status: "ACTIVE",
  });

  if (assignmentCount > 0) {
    return res.status(400).json(
      new ApiResponse(
        400,
        null,
        "Cannot delete section because teachers are actively assigned to it"
      )
    );
  }

  await section.deleteOne();

  await Class.findByIdAndUpdate(section.class, {
    $pull: { sections: section._id },
  });

  return res.status(200).json(
    new ApiResponse(200, null, "Section deleted successfully")
  );
});