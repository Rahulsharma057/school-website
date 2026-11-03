const mongoose = require("mongoose");

const Class = require("../models/Class");
const User = require("../models/User");
const StudentProfile = require("../models/StudentProfile");
const Program = require("../models/Program");
const StudentEnrollment = require("../models/StudentEnrollment");
const AcademicSession = require("../models/AcademicSession");
const {
  syncProfileFromEnrollment,
} = require("../services/enrollmentSyncService");
const generateRollNumber = require("../utils/generateRollNumber");
const generateAdmissionNumber = require("../utils/generateAdmissionNumber");
const generateEnrollmentNumber = require("../utils/generateEnrollmentNumber");
const { hashPassword } = require("../services/authService");
const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");

const uploadToCloudinary = require("../utils/uploadToCloudinary");
const deleteFromCloudinary = require("../utils/deleteFromCloudinary");

const {
  streamStudentProfilePdf,
} = require("../utils/generateStudentProfilePdf");

// ======================================================
// CONSTANTS
// ======================================================

const NESTED_FIELD_KEYS = {
  emergencyContact: ["name", "phone", "relation"],
  address: ["street", "city", "state", "pincode"],
};
/*
const STUDENT_LIST_SELECT =
  "user institutionType class program currentSemester academicYear rollNumber " +
  "status profileStatus profilePhoto dateOfBirth parent admissionNumber " +
  "admissionDate house bloodGroup phone createdAt"; */
// FIX: aadharFrontUrl/aadharBackUrl/aadharNumber were trimmed out of the
// list projection along with the genuinely heavy fields (documents[],
// address, emergencyContact, etc.) — but the list table itself reads
// student.aadharFrontUrl/aadharBackUrl directly to show each row's
// Aadhar-complete/partial/missing badge. Without these in the select,
// that check always saw `undefined` for every student, so the list
// showed "Aadhar missing" even for students who had already uploaded
// both sides. These three are short strings/scalars, not heavy data —
// cheap to include.
const STUDENT_LIST_SELECT =
  "user institutionType class program currentSemester academicYear rollNumber " +
  "status profileStatus profilePhoto dateOfBirth parent admissionNumber " +
  "admissionDate house bloodGroup phone createdAt currentEnrollment " +
  "aadharFrontUrl aadharBackUrl aadharNumber";
const STUDENT_DETAIL_SELECT = "-__v";

// ======================================================
// SAFE UPDATE PICKER
// ======================================================

function pickAllowedUpdates(body = {}, allowedFields = []) {
  const updates = {};

  for (const field of allowedFields) {
    if (!Object.prototype.hasOwnProperty.call(body, field)) {
      continue;
    }

    // Nested fields -> dot notation
    if (NESTED_FIELD_KEYS[field]) {
      const incoming = body[field];

      if (
        incoming &&
        typeof incoming === "object" &&
        !Array.isArray(incoming)
      ) {
        for (const key of NESTED_FIELD_KEYS[field]) {
          if (Object.prototype.hasOwnProperty.call(incoming, key)) {
            updates[`${field}.${key}`] = incoming[key];
          }
        }
      }

      continue;
    }

    updates[field] = body[field];
  }

  return updates;
}

// ======================================================
// OBJECT ID VALIDATOR
// ======================================================

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// ======================================================
// COMMON POPULATE
// ======================================================

const PROFILE_POPULATE = [
  {
    // FIX: "section" doesn't exist on the Class schema — a class's
    // sections are a separate collection. The real, correctly-populated
    // section for a student lives at currentEnrollment.section below;
    // selecting it here just silently returned undefined.
    path: "class",
    select: "className",
  },
  {
    path: "program",
    select: "name code durationYears totalSemesters status",
  },
  {
    path: "user",
    select: "name email role phone isActive createdAt",
  },
  {
    path: "parent",
    select: "name email phone role isActive",
  },
  {
    path: "verifiedBy",
    select: "name email role",
  },
  {
    path: "currentEnrollment",
    select: "enrollmentNumber rollNumber status academicSession class section institutionType",
    populate: [
      { path: "academicSession", select: "code name displayName" },
      { path: "class", select: "className" },
      { path: "section", select: "name" },
    ],
  },
];

// ======================================================
// CREATE STUDENT
// ======================================================

exports.createStudent = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    phone,
    password,

    institutionType = "SCHOOL",

    classId,
    section, // NEW — section bhi ab yahin se pass hoga
    programId,
    currentSemester,

    academicSession, // FIX: academicYear (string) ki jagah — asli source of truth

    address,
    dateOfBirth,

    parentId,
    parentName,
    parentEmail,
    parentPassword,
    parentPhone,

    admissionNumber,
    admissionDate,
    previousSchool,
    house,

    rollNumber: manualRollNumber, // NEW — optional override, warna auto-generate
  } = req.body;

  if (!name || !email || !password || !academicSession) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          400,
          null,
          "name, email, password and academicSession are required",
        ),
      );
  }

  if (!["SCHOOL", "COLLEGE"].includes(institutionType)) {
    return res
      .status(400)
      .json(
        new ApiResponse(400, null, "institutionType must be SCHOOL or COLLEGE"),
      );
  }

  if (!isValidObjectId(academicSession)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid academic session ID"));
  }

  if (institutionType === "SCHOOL" && (!classId || !isValidObjectId(classId))) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          400,
          null,
          "A valid classId is required for school student",
        ),
      );
  }

  if (institutionType === "COLLEGE") {
    if (!programId || !isValidObjectId(programId)) {
      return res
        .status(400)
        .json(
          new ApiResponse(
            400,
            null,
            "A valid programId is required for college student",
          ),
        );
    }

    if (
      currentSemester === undefined ||
      currentSemester === null ||
      Number(currentSemester) < 1
    ) {
      return res
        .status(400)
        .json(
          new ApiResponse(
            400,
            null,
            "Valid currentSemester is required for college student",
          ),
        );
    }
  }

  if (parentId && !isValidObjectId(parentId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid parent ID"));
  }

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const sessionExists =
      await AcademicSession.findById(academicSession).session(session);

    if (!sessionExists) {
      await session.abortTransaction();
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Academic session not found"));
    }

    let sectionDoc = null;

    if (institutionType === "SCHOOL") {
      const schoolClass = await Class.findById(classId).session(session);

      if (!schoolClass) {
        await session.abortTransaction();
        return res
          .status(400)
          .json(new ApiResponse(400, null, "Class not found"));
      }

      if (
        schoolClass.school &&
        sessionExists.school &&
        String(schoolClass.school) !== String(sessionExists.school)
      ) {
        await session.abortTransaction();
        return res
          .status(400)
          .json(new ApiResponse(400, null, "Class and academic session belong to different schools"));
      }

      if (schoolClass.hasSections) {
        if (!section) {
          await session.abortTransaction();
          return res
            .status(400)
            .json(
              new ApiResponse(
                400,
                null,
                "Section is required for a class that has sections",
              ),
            );
        }

        const Section = require("../models/Section");
        sectionDoc = await Section.findById(section).session(session);

        if (!sectionDoc || sectionDoc.class.toString() !== classId.toString()) {
          await session.abortTransaction();
          return res
            .status(400)
            .json(new ApiResponse(400, null, "Invalid section for this class"));
        }
      }
    }

    let program = null;

    if (institutionType === "COLLEGE") {
      program = await Program.findById(programId)
        .session(session)
        .select("_id name code totalSemesters status");

      if (!program) {
        await session.abortTransaction();
        return res
          .status(400)
          .json(new ApiResponse(400, null, "Program not found"));
      }

      if (program.status !== "ACTIVE") {
        await session.abortTransaction();
        return res
          .status(400)
          .json(new ApiResponse(400, null, "Selected program is inactive"));
      }

      if (Number(currentSemester) > Number(program.totalSemesters)) {
        await session.abortTransaction();
        return res
          .status(400)
          .json(
            new ApiResponse(
              400,
              null,
              `currentSemester cannot be greater than ${program.totalSemesters}`,
            ),
          );
      }
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({ email: normalizedEmail })
      .session(session)
      .select("_id");

    if (existingUser) {
      await session.abortTransaction();
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Email already registered"));
    }

    const hashedPassword = await hashPassword(password);

    const createdUsers = await User.create(
      [
        {
          name: name.trim(),
          email: normalizedEmail,
          password: hashedPassword,
          role: "STUDENT",
          createdBy: req.user._id,
        },
      ],
      { session },
    );

    const createdUser = createdUsers[0];

    // ==================================================
    // PARENT (unchanged logic)
    // ==================================================

    let resolvedParentId = null;

    if (parentId) {
      const existingParent = await User.findOne({
        _id: parentId,
        role: "PARENT",
      })
        .session(session)
        .select("_id");

      if (!existingParent) {
        await session.abortTransaction();
        return res
          .status(400)
          .json(
            new ApiResponse(
              400,
              null,
              "Parent not found with the given parentId",
            ),
          );
      }

      resolvedParentId = existingParent._id;
    } else if (parentName && parentEmail) {
      const normalizedParentEmail = parentEmail.trim().toLowerCase();

      const existingParentEmail = await User.findOne({
        email: normalizedParentEmail,
      })
        .session(session)
        .select("_id");

      if (existingParentEmail) {
        await session.abortTransaction();
        return res
          .status(400)
          .json(
            new ApiResponse(
              400,
              null,
              "A user with this parent email already exists. Please select the existing parent.",
            ),
          );
      }

      const parentHashedPassword = await hashPassword(
        parentPassword || Math.random().toString(36).slice(-10),
      );

      const createdParents = await User.create(
        [
          {
            name: parentName.trim(),
            email: normalizedParentEmail,
            phone: parentPhone || "",
            password: parentHashedPassword,
            role: "PARENT",
            createdBy: req.user._id,
          },
        ],
        { session },
      );

      resolvedParentId = createdParents[0]._id;
    }

    if (parentId && parentPhone && resolvedParentId) {
      await User.updateOne(
        { _id: resolvedParentId, role: "PARENT" },
        { $set: { phone: parentPhone } },
        { session },
      );
    }

    // ==================================================
    // ROLL NUMBER — centralized util, scoped by session+class+section
    // (or session+program+semester), SAME logic enrollmentController
    // uses. Fixes: profile aur enrollment pehle alag-alag roll number
    // generate kar sakte the.
    // ==================================================

    const rollNumber = manualRollNumber
      ? String(manualRollNumber).trim()
      : await generateRollNumber(
          institutionType === "SCHOOL"
            ? {
                academicSession,
                class: classId,
                section: sectionDoc?._id || null,
              }
            : {
                academicSession,
                program: programId,
                currentSemester: Number(currentSemester),
              },
          session,
        );

    // ==================================================
    // ADMISSION / ENROLLMENT NUMBER — auto-generated the same way
    // rollNumber is, unless the admin types one in explicitly. Every
    // student gets their own (generateAdmissionNumber scans existing
    // values and hands out the next one), and both the profile and
    // the enrollment record below share it.
    // ==================================================

    const finalAdmissionNumber = admissionNumber?.trim()
      ? admissionNumber.trim()
      : await generateAdmissionNumber(session);

    // ==================================================
    // ENROLLMENT NUMBER — session-specific canonical number for THIS
    // enrollment (distinct from admissionNumber, which is permanent
    // and never changes across sessions/promotions).
    // ==================================================

    const enrollmentNumber = await generateEnrollmentNumber(academicSession, session);

    // ==================================================
    // CREATE PROFILE
    // ==================================================

    const createdProfiles = await StudentProfile.create(
      [
        {
          user: createdUser._id,
          institutionType,
          class: institutionType === "SCHOOL" ? classId : null,
          section:
            institutionType === "SCHOOL" ? sectionDoc?._id || null : null,
          program: institutionType === "COLLEGE" ? programId : null,
          currentSemester:
            institutionType === "COLLEGE" ? Number(currentSemester) : null,
          rollNumber,
          phone: phone?.trim() || "",
          address: address || {},
          dateOfBirth: dateOfBirth || null,
          parent: resolvedParentId,
          admissionNumber: finalAdmissionNumber,
          admissionDate: admissionDate || null,
          previousSchool: previousSchool || "",
          house: house || "",
        },
      ],
      { session },
    );

    const createdProfile = createdProfiles[0];

    // ==================================================
    // NEW — same transaction ke andar StudentEnrollment bhi ban
    // jaata hai, taaki profile aur enrollment din-1 se sync mein
    // rahein (pehle enrollment sirf alag /enrollments API se
    // banta tha, kabhi createStudent ke saath connect nahi tha)
    // ==================================================

    const [enrollment] = await StudentEnrollment.create(
      [
        {
          student: createdUser._id,
          academicSession,
          class: institutionType === "SCHOOL" ? classId : null,
          section:
            institutionType === "SCHOOL" ? sectionDoc?._id || null : null,
          program: institutionType === "COLLEGE" ? programId : null,
          currentSemester:
            institutionType === "COLLEGE" ? Number(currentSemester) : null,
          rollNumber,
          enrollmentNumber,
          admissionNumber: finalAdmissionNumber,
          admissionDate: admissionDate || null,
          institutionType,
          enrollmentType: "FRESH_ADMISSION",
          createdBy: req.user._id,
        },
      ],
      { session },
    );

    // Point the freshly-created profile at its first enrollment —
    // same helper every other enrollment-touching endpoint uses, so
    // this stays the single source of truth for currentEnrollment.
    await syncProfileFromEnrollment(enrollment, { session });

    await session.commitTransaction();

    const populatedProfile = await StudentProfile.findById(createdProfile._id)
      .populate(PROFILE_POPULATE)
      .lean();

    return res
      .status(201)
      .json(
        new ApiResponse(
          201,
          { user: createdUser, profile: populatedProfile, enrollment },
          "Student created successfully",
        ),
      );
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    if (error?.code === 11000) {
      return res
        .status(409)
        .json(
          new ApiResponse(
            409,
            null,
            "This roll number is already assigned for this class/section/session",
          ),
        );
    }

    throw error;
  } finally {
    await session.endSession();
  }
});
// ======================================================
// GET MY PROFILE
// ======================================================

exports.getMyProfile = asyncHandler(async (req, res) => {
  const profile = await StudentProfile.findOne({
    user: req.user._id,
  })
    .populate(PROFILE_POPULATE)
    .lean();

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Student profile not found"));
  }

  return res.json(
    new ApiResponse(200, profile, "Student profile fetched successfully"),
  );
});

// ======================================================
// UPDATE MY PROFILE
// ======================================================

exports.updateMyProfile = asyncHandler(async (req, res) => {
  const profile = await StudentProfile.findOne({
    user: req.user._id,
  });

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Student profile not found"));
  }

  if (profile.profileStatus === "VERIFIED") {
    return res
      .status(403)
      .json(
        new ApiResponse(
          403,
          null,
          "Your profile has been verified and locked. Only admin can update it.",
        ),
      );
  }

  const updates = pickAllowedUpdates(
    req.body,
    StudentProfile.SELF_EDITABLE_FIELDS,
  );

  if (Object.keys(updates).length === 0) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "No editable fields provided"));
  }

  // set() dot-notation ("address.city") sahi se handle karta hai
  profile.set(updates);

  // ab pre("validate") hook trigger hoga
  await profile.save();

  const populatedProfile = await StudentProfile.findById(profile._id)
    .populate(PROFILE_POPULATE)
    .lean();

  return res.json(
    new ApiResponse(200, populatedProfile, "Profile updated successfully"),
  );
});

// ======================================================
// UPDATE STUDENT BY ADMIN
// ======================================================
// ======================================================
// UPDATE STUDENT BY ADMIN
// ======================================================

exports.updateStudentByAdmin = asyncHandler(async (req, res) => {
  const { studentId } = req.params;

  if (!isValidObjectId(studentId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid student ID"));
  }

  const updates = pickAllowedUpdates(
    req.body,
    StudentProfile.ADMIN_ONLY_FIELDS,
  );

  if (Object.keys(updates).length === 0) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "No admin-editable fields provided"));
  }

  // ====================================================
  // NEW: class-XOR-program exclusivity — StudentEnrollment mein
  // ye check pehle se tha (pre-validate hook), StudentProfile mein
  // missing tha, isliye admin dono ek saath set kar sakta tha bina
  // kisi error ke.
  // ====================================================

  if (
    Object.prototype.hasOwnProperty.call(updates, "class") &&
    Object.prototype.hasOwnProperty.call(updates, "program") &&
    updates.class &&
    updates.program
  ) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          400,
          null,
          "A student cannot have both a class and a program",
        ),
      );
  }

  // ====================================================
  // NEW: currentSemester vs Program.totalSemesters — pehle sirf
  // createStudent mein check hota tha, admin edit se ye rule bypass
  // ho jaata tha (koi bhi semester value set kar sakta tha).
  // Agar request mein khud program bhi bhej rahe hain to usी se check
  // hoga, warna student ka existing program uthaya jaayega.
  // ====================================================

  if (updates.currentSemester !== undefined && updates.currentSemester !== null) {
    let programId = updates.program;

    if (!programId) {
      const existingProfile = await StudentProfile.findById(studentId)
        .select("program")
        .lean();

      programId = existingProfile?.program || null;
    }

    if (programId) {
      const programDoc = await Program.findById(programId)
        .select("totalSemesters")
        .lean();

      if (
        programDoc &&
        Number(updates.currentSemester) > Number(programDoc.totalSemesters)
      ) {
        return res
          .status(400)
          .json(
            new ApiResponse(
              400,
              null,
              `currentSemester cannot be greater than ${programDoc.totalSemesters}`,
            ),
          );
      }
    }
  }

  // ====================================================
  // PARENT VALIDATION
  // ====================================================

  if (
    Object.prototype.hasOwnProperty.call(updates, "parent") &&
    updates.parent
  ) {
    if (!isValidObjectId(updates.parent)) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Invalid parent ID"));
    }

    const parent = await User.findOne({
      _id: updates.parent,
      role: "PARENT",
    }).select("_id");

    if (!parent) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Parent not found with the given ID"));
    }
  }

  // ====================================================
  // STATUS
  // ====================================================

  if (updates.status === "ACTIVE") {
    updates.leftDate = null;
    updates.leftReason = "";
  }

  if (updates.status === "LEFT" && !updates.leftDate) {
    updates.leftDate = new Date();
  }

  // ====================================================
  // TRANSACTION
  // ====================================================

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const profile = await StudentProfile.findById(studentId).session(session);

    if (!profile) {
      await session.abortTransaction();

      return res
        .status(404)
        .json(new ApiResponse(404, null, "Student profile not found"));
    }

    // FIX: rollNumber's real, validated source of truth is the current
    // StudentEnrollment (unique per academicSession+class+section/
    // program+semester) — this used to only ever touch
    // StudentProfile.rollNumber, which has no uniqueness constraint of
    // its own. That let an admin silently set a DUPLICATE roll number
    // here (profile would happily save it) while the enrollment — the
    // thing promotion, enrollment number generation and every roster
    // screen actually trust — quietly kept the OLD one, going out of
    // sync with what this edit screen just showed as saved.
    if (
      Object.prototype.hasOwnProperty.call(updates, "rollNumber") &&
      updates.rollNumber !== profile.rollNumber &&
      profile.currentEnrollment
    ) {
      await StudentEnrollment.findByIdAndUpdate(
        profile.currentEnrollment,
        { $set: { rollNumber: updates.rollNumber } },
        { session, runValidators: true },
      );
    }

    profile.set(updates);

    // pre("validate") hook ab trigger hoga — institutionType/class/program
    // consistency properly enforce hogi
    await profile.save({ session });

    if (updates.status === "LEFT") {
      await User.findByIdAndUpdate(
        profile.user,
        { $set: { isActive: false } },
        { session },
      );
    }

    if (updates.status === "ACTIVE") {
      await User.findByIdAndUpdate(
        profile.user,
        { $set: { isActive: true } },
        { session },
      );
    }

    await session.commitTransaction();

    const populated = await StudentProfile.findById(profile._id)
      .populate(PROFILE_POPULATE)
      .lean();

    return res.json(
      new ApiResponse(200, populated, "Student updated successfully"),
    );
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    if (error?.code === 11000) {
      return res
        .status(409)
        .json(
          new ApiResponse(
            409,
            null,
            "This roll number is already assigned for this academic year",
          ),
        );
    }

    throw error;
  } finally {
    await session.endSession();
  }
});
// GET ALL STUDENTS
// ADMIN — PAGINATED + SEARCH + FILTER
// ======================================================

/* exports.getAllStudents = asyncHandler(async (req, res) => {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);

  const limit = Math.min(
    Math.max(Number.parseInt(req.query.limit, 10) || 20, 1),
    100,
  );

  const {
    search = "",
    classId = "",
    programId = "",
    status = "",
    institutionType = "",
    academicYear = "",
  } = req.query;

  const filter = {};

  // ------------------------------------------------------
  // CLASS FILTER
  // ------------------------------------------------------

  if (classId) {
    if (!mongoose.Types.ObjectId.isValid(classId)) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Invalid class ID"));
    }

    filter.class = classId;
  }

  // ------------------------------------------------------
  // PROGRAM FILTER
  // ------------------------------------------------------

  if (programId) {
    if (!mongoose.Types.ObjectId.isValid(programId)) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Invalid program ID"));
    }

    filter.program = programId;
  }

  // ------------------------------------------------------
  // STATUS
  // ------------------------------------------------------

  if (status) {
    filter.status = status;
  }

  // ------------------------------------------------------
  // INSTITUTION TYPE
  // ------------------------------------------------------

  if (institutionType) {
    if (!["SCHOOL", "COLLEGE"].includes(institutionType)) {
      return res
        .status(400)
        .json(
          new ApiResponse(
            400,
            null,
            "institutionType must be SCHOOL or COLLEGE",
          ),
        );
    }

    filter.institutionType = institutionType;
  }

  // ------------------------------------------------------
  // ACADEMIC YEAR
  // ------------------------------------------------------

  if (academicYear.trim()) {
    filter.academicYear = academicYear.trim();
  }

  // ------------------------------------------------------
  // SEARCH
  // Searches:
  // student name
  // email
  // roll number
  // admission number
  // ------------------------------------------------------

  if (search.trim()) {
    const term = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const regex = new RegExp(term, "i");

    const matchingUsers = await User.find({
      role: "STUDENT",
      $or: [{ name: regex }, { email: regex }],
    })
      .select("_id")
      .lean();

    filter.$or = [
      { rollNumber: regex },
      { admissionNumber: regex },
      {
        user: {
          $in: matchingUsers.map((user) => user._id),
        },
      },
    ];
  }

  const skip = (page - 1) * limit;

  const [students, total] = await Promise.all([
    StudentProfile.find(filter)
    .select(
  [
    "user",
    "institutionType",
    "class",
    "program",
    "currentSemester",
    "rollNumber",
    "academicYear",
    "parent",
    "dateOfBirth",
    "status",
    "profileStatus",
    "profilePhoto",
    "phone",    "bloodGroup",    
    "admissionNumber",
    "admissionDate",

    // Personal details
    "fatherName",
    "motherName",
    "guardianOccupation",
    "category",
    "religion",
    "nationality",

    // Address / contact
    "address",
    "emergencyContact",

    // Other details
    "previousSchool",
    "house",
    "transportMode",
    "busRoute",
    "medicalConditions",
    "bio",

    // Aadhaar/documents
    "aadharNumber",
    "aadharFrontUrl",
    "aadharBackUrl",
    "documents",

    "createdAt",
  ].join(" "),
)
      .populate("user", "name email role isActive")
      .populate("parent", "name email phone")
      .populate("class", "className section")
      .populate("program", "name code totalSemesters")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    StudentProfile.countDocuments(filter),
  ]);

  return res.json(
    new ApiResponse(
      200,
      {
        students,

        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasNextPage: page < Math.ceil(total / limit),
          hasPrevPage: page > 1,
        },
      },
      "Students fetched successfully",
    ),
  );
}); */

exports.getAllStudents = asyncHandler(async (req, res) => {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);

  const limit = Math.min(
    Math.max(Number.parseInt(req.query.limit, 10) || 20, 1),
    100,
  );

  const {
    search = "",
    classId = "",
    programId = "",
    status = "",
    institutionType = "",
    academicYear = "",
  } = req.query;

  const filter = {};

  if (classId) {
    if (!mongoose.Types.ObjectId.isValid(classId)) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Invalid class ID"));
    }
    filter.class = classId;
  }

  if (programId) {
    if (!mongoose.Types.ObjectId.isValid(programId)) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Invalid program ID"));
    }
    filter.program = programId;
  }

  if (status) {
    filter.status = status;
  }

  if (institutionType) {
    if (!["SCHOOL", "COLLEGE"].includes(institutionType)) {
      return res
        .status(400)
        .json(
          new ApiResponse(
            400,
            null,
            "institutionType must be SCHOOL or COLLEGE",
          ),
        );
    }
    filter.institutionType = institutionType;
  }

  if (academicYear.trim()) {
    filter.academicYear = academicYear.trim();
  }

  if (search.trim()) {
    const term = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(term, "i");

    const matchingUsers = await User.find({
      role: "STUDENT",
      $or: [{ name: regex }, { email: regex }],
    })
      .select("_id")
      .lean();

    filter.$or = [
      { rollNumber: regex },
      { admissionNumber: regex },
      {
        user: {
          $in: matchingUsers.map((user) => user._id),
        },
      },
    ];
  }

  const skip = (page - 1) * limit;

  const [students, total] = await Promise.all([
    StudentProfile.find(filter)
      .select(STUDENT_LIST_SELECT) // ← fix: heavy fields hata diye, ab sirf list ke zaroori fields
      .populate("user", "name email role isActive")
      .populate("parent", "name email phone")
      .populate("class", "className")
      .populate("program", "name code totalSemesters")
      .populate({
        path: "currentEnrollment",
        select: "enrollmentNumber rollNumber status academicSession class section",
        populate: [
          { path: "academicSession", select: "code name displayName" },
          { path: "class", select: "className" },
          { path: "section", select: "name" },
        ],
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    StudentProfile.countDocuments(filter),
  ]);

  return res.json(
    new ApiResponse(
      200,
      {
        students,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasNextPage: page < Math.ceil(total / limit),
          hasPrevPage: page > 1,
        },
      },
      "Students fetched successfully",
    ),
  );
});
// ======================================================
// GET STUDENT BY ID
// FULL DETAIL VIEW
// ======================================================

exports.getStudentById = asyncHandler(async (req, res) => {
  const { studentId } = req.params;

  if (!isValidObjectId(studentId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid student ID"));
  }

  const profile = await StudentProfile.findById(studentId)
    .select(STUDENT_DETAIL_SELECT)
    .populate(PROFILE_POPULATE)
    .lean();

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Student profile not found"));
  }

  return res.json(
    new ApiResponse(200, profile, "Student profile fetched successfully"),
  );
});

// ======================================================
// GET STUDENTS BY CLASS
//
// Examples:
//
// GET /students/class/:classId
// GET /students/class/:classId?page=1&limit=50
// GET /students/class/:classId?all=true
//
// all=true:
// attendance/result generation jaise cases ke liye
// saare active students return karega.
// ======================================================

exports.getStudentsByClass = asyncHandler(async (req, res) => {
  const { classId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(classId)) {
    return res.status(400).json(new ApiResponse(400, null, "Invalid class ID"));
  }

  const classData = await Class.findById(classId)
    .select("className")
    .lean();

  if (!classData) {
    return res.status(404).json(new ApiResponse(404, null, "Class not found"));
  }

  // ------------------------------------------------------
  // ALL STUDENTS MODE
  // Attendance / Result / Bulk operations
  // ------------------------------------------------------

  if (req.query.all === "true") {
    const allFilter = {
      class: classId,
      institutionType: "SCHOOL",
      status: "ACTIVE",
    };
    // NEW — optional section narrowing, for screens (Collect Fee, Assign
    // Fee) that need "just this section", not the whole class.
    if (req.query.section) allFilter.section = req.query.section;

    const students = await StudentProfile.find(allFilter)
      .select(
        [
          "user",
          "class",
          "section",
          "rollNumber",
          "academicYear",
          "status",
          "profileStatus",
          "profilePhoto",
        ].join(" "),
      )
      .populate("user", "name email isActive")
      .populate("class", "className")
      .populate("section", "name")
      .sort({ rollNumber: 1 })
      .lean();

    return res.json(
      new ApiResponse(
        200,
        {
          class: classData,
          students,
          total: students.length,
        },
        "Class students fetched successfully",
      ),
    );
  }

  // ------------------------------------------------------
  // PAGINATED MODE
  // Student list/table
  // ------------------------------------------------------

  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);

  const limit = Math.min(
    Math.max(Number.parseInt(req.query.limit, 10) || 50, 1),
    100,
  );

  const skip = (page - 1) * limit;

  const filter = {
    class: classId,
    institutionType: "SCHOOL",
    status: "ACTIVE",
  };
  if (req.query.section) filter.section = req.query.section;

  const search = req.query.search?.trim();

  if (search) {
    const term = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const regex = new RegExp(term, "i");

    const matchingUsers = await User.find({
      role: "STUDENT",
      $or: [{ name: regex }, { email: regex }],
    })
      .select("_id")
      .lean();

    filter.$or = [
      { rollNumber: regex },
      { admissionNumber: regex },
      {
        user: {
          $in: matchingUsers.map((user) => user._id),
        },
      },
    ];
  }

  const [students, total] = await Promise.all([
    StudentProfile.find(filter)
      .select(
        [
          "user",
          "class",
          "section",
          "rollNumber",
          "academicYear",
          "status",
          "profileStatus",
          "profilePhoto",
          "phone",
          "admissionNumber",
        ].join(" "),
      )
      .populate("user", "name email role isActive")
      .populate("class", "className")
      .populate("section", "name")
      .sort({ rollNumber: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    StudentProfile.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limit);

  return res.json(
    new ApiResponse(
      200,
      {
        class: classData,

        students,

        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      },
      "Class students fetched successfully",
    ),
  );
});
// ======================================================
// GET STUDENTS BY PROGRAM
// COLLEGE
// ======================================================

exports.getStudentsByProgram = asyncHandler(async (req, res) => {
  const { programId } = req.params;

  if (!isValidObjectId(programId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid program ID"));
  }

  const {
    currentSemester = "",
    academicYear = "",
    status = "ACTIVE",
  } = req.query;

  const filter = {
    program: programId,
    institutionType: "COLLEGE",
  };

  if (status) {
    filter.status = status;
  }

  if (currentSemester) {
    filter.currentSemester = Number(currentSemester);
  }

  if (academicYear.trim()) {
    filter.academicYear = academicYear.trim();
  }

  const students = await StudentProfile.find(filter)
    .select(
      "user program currentSemester rollNumber " +
        "academicYear status profilePhoto",
    )
    .populate("user", "name email isActive")
    .populate("program", "name code durationYears totalSemesters")
    .populate("parent", "name email phone")
    .sort({
      currentSemester: 1,
      rollNumber: 1,
      _id: 1,
    })
    .lean();

  return res.json(
    new ApiResponse(200, students, "Students fetched successfully"),
  );
});

// ======================================================
// UPLOAD AADHAR
// ======================================================

exports.uploadStudentAadhar = asyncHandler(async (req, res) => {
  const { studentId } = req.params;

  if (!isValidObjectId(studentId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid student ID"));
  }

  const frontFile = req.files?.aadharFront?.[0];

  const backFile = req.files?.aadharBack?.[0];

  if (!frontFile && !backFile) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          400,
          null,
          "Upload at least one of: aadharFront, aadharBack",
        ),
      );
  }

  const profile = await StudentProfile.findById(studentId);

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Student profile not found"));
  }

  const oldFrontPublicId = profile.aadharFrontPublicId;

  const oldBackPublicId = profile.aadharBackPublicId;

  const uploadedNewFiles = [];

  try {
    let frontResult = null;
    let backResult = null;

    if (frontFile) {
      frontResult = await uploadToCloudinary(frontFile, {
        folder: "school-website/aadhar-cards/students",
        resourceType: "auto",
      });

      uploadedNewFiles.push(frontResult.public_id);
    }

    if (backFile) {
      backResult = await uploadToCloudinary(backFile, {
        folder: "school-website/aadhar-cards/students",
        resourceType: "auto",
      });

      uploadedNewFiles.push(backResult.public_id);
    }

    if (frontResult) {
      profile.aadharFrontUrl = frontResult.secure_url;

      profile.aadharFrontPublicId = frontResult.public_id;
    }

    if (backResult) {
      profile.aadharBackUrl = backResult.secure_url;

      profile.aadharBackPublicId = backResult.public_id;
    }

    await profile.save();

    const oldFiles = [];

    if (frontResult && oldFrontPublicId) {
      oldFiles.push(oldFrontPublicId);
    }

    if (backResult && oldBackPublicId) {
      oldFiles.push(oldBackPublicId);
    }

    for (const publicId of oldFiles) {
      try {
        await deleteFromCloudinary(publicId);
      } catch (error) {
        console.error(`Failed to delete old Aadhar file: ${publicId}`, error);
      }
    }

    return res.json(
      new ApiResponse(
        200,
        {
          aadharFrontUrl: profile.aadharFrontUrl,

          aadharBackUrl: profile.aadharBackUrl,
        },
        "Aadhar card uploaded successfully",
      ),
    );
  } catch (error) {
    for (const publicId of uploadedNewFiles) {
      try {
        await deleteFromCloudinary(publicId);
      } catch (cleanupError) {
        console.error(
          `Failed to cleanup Cloudinary file: ${publicId}`,
          cleanupError,
        );
      }
    }

    throw error;
  }
});

// ======================================================
// UPLOAD STUDENT DOCUMENT — ADMIN
// ======================================================

exports.uploadStudentDocument = asyncHandler(async (req, res) => {
  const { studentId } = req.params;

  const type = req.body.type || "OTHER";

  const label = req.body.label || "";

  if (!isValidObjectId(studentId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid student ID"));
  }

  if (!req.files || req.files.length === 0) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "No files uploaded"));
  }

  if (!StudentProfile.DOCUMENT_TYPES.includes(type)) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          400,
          null,
          `Invalid document type. Allowed: ${StudentProfile.DOCUMENT_TYPES.join(", ")}`,
        ),
      );
  }

  if (type === "OTHER" && !label.trim()) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          400,
          null,
          "Label is required when document type is OTHER",
        ),
      );
  }

  const profile = await StudentProfile.findById(studentId);

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Student profile not found"));
  }

  const uploaded = [];
  const uploadedPublicIds = [];

  try {
    for (const file of req.files) {
      const result = await uploadToCloudinary(file, {
        folder: "school-website/documents/students",
        resourceType: "auto",
      });

      const doc = {
        type,
        label: label.trim(),
        url: result.secure_url,
        publicId: result.public_id,
        originalName: file.originalname || "",
        uploadedBy: req.user._id,
        uploadedAt: new Date(),
      };

      uploaded.push(doc);
      uploadedPublicIds.push(result.public_id);
    }

    profile.documents.push(...uploaded);

    await profile.save();

    return res.status(201).json(
      new ApiResponse(
        201,
        {
          documents: profile.documents,
          uploaded,
        },
        "Document(s) uploaded successfully",
      ),
    );
  } catch (error) {
    for (const publicId of uploadedPublicIds) {
      try {
        await deleteFromCloudinary(publicId);
      } catch (cleanupError) {
        console.error(
          `Failed to cleanup Cloudinary file: ${publicId}`,
          cleanupError,
        );
      }
    }

    throw error;
  }
});

// ======================================================
// DELETE STUDENT DOCUMENT — ADMIN
// ======================================================

exports.deleteStudentDocument = asyncHandler(async (req, res) => {
  const { studentId, documentId } = req.params;

  if (!isValidObjectId(studentId) || !isValidObjectId(documentId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid student ID or document ID"));
  }

  const profile = await StudentProfile.findById(studentId);

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Student profile not found"));
  }

  const doc = profile.documents.id(documentId);

  if (!doc) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Document not found"));
  }

  const publicId = doc.publicId;

  doc.deleteOne();

  await profile.save();

  // DB success ke baad cloud delete
  if (publicId) {
    try {
      await deleteFromCloudinary(publicId);
    } catch (error) {
      console.error("Failed to delete Cloudinary document:", publicId, error);
    }
  }

  return res.json(
    new ApiResponse(
      200,
      {
        documents: profile.documents,
      },
      "Document removed successfully",
    ),
  );
});

// ======================================================
// GET MY DOCUMENTS
// ======================================================

exports.getMyDocuments = asyncHandler(async (req, res) => {
  const profile = await StudentProfile.findOne({
    user: req.user._id,
  })
    .select("documents")
    .lean();

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Student profile not found"));
  }

  return res.json(
    new ApiResponse(200, profile.documents, "Documents fetched successfully"),
  );
});

// ======================================================
// UPLOAD MY DOCUMENT
// ======================================================

exports.uploadMyDocument = asyncHandler(async (req, res) => {
  const type = req.body.type || "OTHER";

  const label = req.body.label || "";

  if (!req.files || req.files.length === 0) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "No files uploaded"));
  }

  if (!StudentProfile.DOCUMENT_TYPES.includes(type)) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          400,
          null,
          `Invalid document type. Allowed: ${StudentProfile.DOCUMENT_TYPES.join(", ")}`,
        ),
      );
  }

  if (type === "OTHER" && !label.trim()) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          400,
          null,
          "Label is required when document type is OTHER",
        ),
      );
  }

  const profile = await StudentProfile.findOne({
    user: req.user._id,
  });

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Student profile not found"));
  }

  const uploaded = [];
  const uploadedPublicIds = [];

  try {
    for (const file of req.files) {
      const result = await uploadToCloudinary(file, {
        folder: "school-website/documents/students",
        resourceType: "auto",
      });

      const doc = {
        type,
        label: label.trim(),
        url: result.secure_url,
        publicId: result.public_id,
        originalName: file.originalname || "",
        uploadedBy: req.user._id,
        uploadedAt: new Date(),
      };

      profile.documents.push(doc);
      uploaded.push(doc);
      uploadedPublicIds.push(result.public_id);
    }

    await profile.save();

    return res.status(201).json(
      new ApiResponse(
        201,
        {
          documents: profile.documents,
          uploaded,
        },
        "Document(s) uploaded successfully",
      ),
    );
  } catch (error) {
    for (const publicId of uploadedPublicIds) {
      try {
        await deleteFromCloudinary(publicId);
      } catch (cleanupError) {
        console.error(
          `Failed to cleanup Cloudinary file: ${publicId}`,
          cleanupError,
        );
      }
    }

    throw error;
  }
});

// ======================================================
// DELETE MY DOCUMENT
// ======================================================

exports.deleteMyDocument = asyncHandler(async (req, res) => {
  const { documentId } = req.params;

  if (!isValidObjectId(documentId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid document ID"));
  }

  const profile = await StudentProfile.findOne({
    user: req.user._id,
  });

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Student profile not found"));
  }

  const doc = profile.documents.id(documentId);

  if (!doc) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Document not found"));
  }

  if (String(doc.uploadedBy) !== String(req.user._id)) {
    return res
      .status(403)
      .json(
        new ApiResponse(
          403,
          null,
          "You can only delete documents you uploaded",
        ),
      );
  }

  const publicId = doc.publicId;

  doc.deleteOne();

  await profile.save();

  if (publicId) {
    try {
      await deleteFromCloudinary(publicId);
    } catch (error) {
      console.error("Failed to delete Cloudinary document:", publicId, error);
    }
  }

  return res.json(
    new ApiResponse(
      200,
      {
        documents: profile.documents,
      },
      "Document removed successfully",
    ),
  );
});

// ======================================================
// DOWNLOAD STUDENT PROFILE PDF — ADMIN
// ======================================================

exports.downloadStudentProfileByAdmin = asyncHandler(async (req, res) => {
  const { studentId } = req.params;

  if (!isValidObjectId(studentId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid student ID"));
  }

  const profile =
    await StudentProfile.findById(studentId).populate(PROFILE_POPULATE);

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Student profile not found"));
  }

  const safeName = (profile.user?.name || "student")
    .replace(/[^a-z0-9]/gi, "_")
    .slice(0, 100);

  res.setHeader("Content-Type", "application/pdf");

  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${safeName}_profile.pdf"`,
  );

  await streamStudentProfilePdf(profile.toObject(), res, {
    schoolName: process.env.SCHOOL_NAME || "School",
  });
});

// ======================================================
// DOWNLOAD MY PROFILE
// ======================================================

exports.downloadMyProfile = asyncHandler(async (req, res) => {
  const profile = await StudentProfile.findOne({
    user: req.user._id,
  }).populate(PROFILE_POPULATE);

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Student profile not found"));
  }

  const safeName = (profile.user?.name || "my_profile")
    .replace(/[^a-z0-9]/gi, "_")
    .slice(0, 100);

  res.setHeader("Content-Type", "application/pdf");

  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${safeName}_profile.pdf"`,
  );

  await streamStudentProfilePdf(profile.toObject(), res, {
    schoolName: process.env.SCHOOL_NAME || "School",
  });
});

// ======================================================
// UPLOAD MY PROFILE PHOTO
// ======================================================

exports.uploadMyProfilePhoto = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "No profile photo uploaded"));
  }

  const profile = await StudentProfile.findOne({
    user: req.user._id,
  });

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Student profile not found"));
  }

  const oldPublicId = profile.profilePhotoPublicId;

  const result = await uploadToCloudinary(req.file, {
    folder: "school-website/profile-photos/students",
    resourceType: "image",
  });

  try {
    profile.profilePhoto = result.secure_url;

    profile.profilePhotoPublicId = result.public_id;

    await profile.save();
  } catch (error) {
    try {
      await deleteFromCloudinary(result.public_id);
    } catch (cleanupError) {
      console.error("Failed to cleanup new profile photo", cleanupError);
    }

    throw error;
  }

  if (oldPublicId) {
    try {
      await deleteFromCloudinary(oldPublicId);
    } catch (error) {
      console.error("Failed to delete old profile photo", oldPublicId, error);
    }
  }

  return res.json(
    new ApiResponse(
      200,
      {
        profilePhoto: profile.profilePhoto,

        profilePhotoPublicId: profile.profilePhotoPublicId,
      },
      "Profile photo uploaded successfully",
    ),
  );
});

// ======================================================
// DELETE STUDENT
// ======================================================

exports.deleteStudent = asyncHandler(async (req, res) => {
  const { studentId } = req.params;

  if (!isValidObjectId(studentId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid student ID"));
  }

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const profile = await StudentProfile.findById(studentId).session(session);

    if (!profile) {
      await session.abortTransaction();

      return res
        .status(404)
        .json(new ApiResponse(404, null, "Student profile not found"));
    }

    const userId = profile.user;

    const cloudinaryPublicIds = [];

    if (profile.profilePhotoPublicId) {
      cloudinaryPublicIds.push(profile.profilePhotoPublicId);
    }

    if (profile.aadharFrontPublicId) {
      cloudinaryPublicIds.push(profile.aadharFrontPublicId);
    }

    if (profile.aadharBackPublicId) {
      cloudinaryPublicIds.push(profile.aadharBackPublicId);
    }

    for (const doc of profile.documents || []) {
      if (doc.publicId) {
        cloudinaryPublicIds.push(doc.publicId);
      }
    }

    // Remove duplicate public IDs
    const uniquePublicIds = [...new Set(cloudinaryPublicIds)];

    await StudentProfile.deleteOne({
      _id: profile._id,
    }).session(session);

    await User.deleteOne({
      _id: userId,
      role: "STUDENT",
    }).session(session);

    await session.commitTransaction();

    // Cloudinary cleanup after transaction
    for (const publicId of uniquePublicIds) {
      try {
        await deleteFromCloudinary(publicId);
      } catch (error) {
        console.error(`Failed to delete Cloudinary file: ${publicId}`, error);
      }
    }

    return res.json(
      new ApiResponse(
        200,
        null,
        "Student and associated files deleted successfully",
      ),
    );
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    throw error;
  } finally {
    await session.endSession();
  }
});

// ======================================================
// MARK STUDENT LEFT
// ======================================================

exports.markStudentLeft = asyncHandler(async (req, res) => {
  const { reason } = req.body;

  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid student ID"));
  }

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const profile = await StudentProfile.findById(id).session(session);

    if (!profile) {
      await session.abortTransaction();

      return res
        .status(404)
        .json(new ApiResponse(404, null, "Student profile not found"));
    }

    if (profile.status === "LEFT") {
      await session.abortTransaction();

      return res
        .status(400)
        .json(new ApiResponse(400, null, "Student already marked as left"));
    }

    profile.status = "LEFT";
    profile.leftReason = reason || "";
    profile.leftDate = new Date();

    await profile.save({
      session,
    });

    await User.findByIdAndUpdate(
      profile.user,
      {
        $set: {
          isActive: false,
        },
      },
      { session },
    );

    await session.commitTransaction();

    return res.json(
      new ApiResponse(200, profile, "Student marked as left successfully"),
    );
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    throw error;
  } finally {
    await session.endSession();
  }
});

// ======================================================
// REACTIVATE STUDENT
// ======================================================

exports.reactivateStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid student ID"));
  }

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const profile = await StudentProfile.findById(id).session(session);

    if (!profile) {
      await session.abortTransaction();

      return res
        .status(404)
        .json(new ApiResponse(404, null, "Student profile not found"));
    }

    if (profile.status === "ACTIVE") {
      await session.abortTransaction();

      return res
        .status(400)
        .json(new ApiResponse(400, null, "Student is already active"));
    }

    profile.status = "ACTIVE";
    profile.leftReason = "";
    profile.leftDate = null;

    await profile.save({
      session,
    });

    await User.findByIdAndUpdate(
      profile.user,
      {
        $set: {
          isActive: true,
        },
      },
      { session },
    );

    await session.commitTransaction();

    return res.json(
      new ApiResponse(200, profile, "Student reactivated successfully"),
    );
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    throw error;
  } finally {
    await session.endSession();
  }
});

// ======================================================
// GET LEFT STUDENTS
// ======================================================

exports.getLeftStudents = asyncHandler(async (req, res) => {
  const students = await StudentProfile.find({
    status: "LEFT",
  })
    .select(
      "user class section program rollNumber academicYear " +
        "status leftReason leftDate profilePhoto",
    )
    .populate("user", "name email isActive")
    .populate("class", "className")
    .populate("section", "name")
    .populate("program", "name code")
    .sort({
      leftDate: -1,
      _id: -1,
    })
    .lean();

  return res.json(
    new ApiResponse(200, students, "Left students fetched successfully"),
  );
});

// ======================================================
// VERIFY STUDENT PROFILE
// ======================================================

exports.verifyStudentProfile = asyncHandler(async (req, res) => {
  const { studentId } = req.params;

  if (!isValidObjectId(studentId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid student ID"));
  }

  const profile = await StudentProfile.findById(studentId);

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Student profile not found"));
  }

  if (profile.profileStatus === "VERIFIED") {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Student profile is already verified"));
  }

  profile.profileStatus = "VERIFIED";

  profile.verifiedAt = new Date();

  profile.verifiedBy = req.user._id;

  profile.rejectionReason = "";

  await profile.save();

  const populatedProfile = await StudentProfile.findById(profile._id)
    .populate(PROFILE_POPULATE)
    .lean();

  return res.json(
    new ApiResponse(
      200,
      populatedProfile,
      "Student profile verified successfully",
    ),
  );
});

// ======================================================
// UNVERIFY STUDENT PROFILE
// ======================================================

exports.unverifyStudentProfile = asyncHandler(async (req, res) => {
  const { studentId } = req.params;

  if (!isValidObjectId(studentId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid student ID"));
  }

  const profile = await StudentProfile.findById(studentId);

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Student profile not found"));
  }

  profile.profileStatus = "PENDING";

  profile.verifiedAt = null;
  profile.verifiedBy = null;

  await profile.save();

  return res.json(
    new ApiResponse(200, profile, "Student profile unlocked successfully"),
  );
});

// ======================================================
// STUDENT STATISTICS
//
// GET /students/statistics
//
// Optional:
// ?academicYear=2026-27
//
// Returns:
// - total school students
// - total active students
// - total left students
// - class-wise student count
// - missing Aadhaar
// - missing Aadhaar front
// - missing Aadhaar back
// - missing documents
// ======================================================

exports.getStudentStatistics = asyncHandler(async (req, res) => {
  const academicYear = req.query.academicYear?.trim();

  const baseMatch = {
    institutionType: "SCHOOL",
  };

  if (academicYear) {
    baseMatch.academicYear = academicYear;
  }

  const [overall, classWise, missingAadhar, documentStatistics] =
    await Promise.all([
      // ==================================================
      // OVERALL
      // ==================================================

      StudentProfile.aggregate([
        {
          $match: baseMatch,
        },
        {
          $group: {
            _id: null,

            totalStudents: {
              $sum: 1,
            },

            activeStudents: {
              $sum: {
                $cond: [{ $eq: ["$status", "ACTIVE"] }, 1, 0],
              },
            },

            leftStudents: {
              $sum: {
                $cond: [{ $eq: ["$status", "LEFT"] }, 1, 0],
              },
            },

            graduatedStudents: {
              $sum: {
                $cond: [{ $eq: ["$status", "GRADUATED"] }, 1, 0],
              },
            },

            verifiedProfiles: {
              $sum: {
                $cond: [
                  {
                    $eq: ["$profileStatus", "VERIFIED"],
                  },
                  1,
                  0,
                ],
              },
            },

            pendingProfiles: {
              $sum: {
                $cond: [
                  {
                    $ne: ["$profileStatus", "VERIFIED"],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),

      // ==================================================
      // CLASS-WISE COUNT
      // ==================================================

      StudentProfile.aggregate([
        {
          $match: {
            ...baseMatch,
            class: {
              $ne: null,
            },
          },
        },

        {
          $group: {
            _id: "$class",

            totalStudents: {
              $sum: 1,
            },

            activeStudents: {
              $sum: {
                $cond: [{ $eq: ["$status", "ACTIVE"] }, 1, 0],
              },
            },

            leftStudents: {
              $sum: {
                $cond: [{ $eq: ["$status", "LEFT"] }, 1, 0],
              },
            },

            missingAadhar: {
              $sum: {
                $cond: [
                  {
                    $or: [
                      {
                        $eq: [
                          {
                            $ifNull: ["$aadharNumber", ""],
                          },
                          "",
                        ],
                      },
                      {
                        $eq: [
                          {
                            $ifNull: ["$aadharFrontUrl", ""],
                          },
                          "",
                        ],
                      },
                      {
                        $eq: [
                          {
                            $ifNull: ["$aadharBackUrl", ""],
                          },
                          "",
                        ],
                      },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },

        {
          $lookup: {
            from: "classes",
            localField: "_id",
            foreignField: "_id",
            as: "class",
          },
        },

        {
          $unwind: {
            path: "$class",
            preserveNullAndEmptyArrays: true,
          },
        },

        {
          $project: {
            _id: 0,

            classId: "$_id",

            className: "$class.className",

            totalStudents: 1,

            activeStudents: 1,

            leftStudents: 1,

            missingAadhar: 1,
          },
        },

        {
          $sort: {
            className: 1,
            section: 1,
          },
        },
      ]),

      // ==================================================
      // AADHAAR STATISTICS
      // ==================================================

      StudentProfile.aggregate([
        {
          $match: baseMatch,
        },

        {
          $group: {
            _id: null,

            total: {
              $sum: 1,
            },

            missingAadharNumber: {
              $sum: {
                $cond: [
                  {
                    $eq: [
                      {
                        $ifNull: ["$aadharNumber", ""],
                      },
                      "",
                    ],
                  },
                  1,
                  0,
                ],
              },
            },

            missingAadharFront: {
              $sum: {
                $cond: [
                  {
                    $eq: [
                      {
                        $ifNull: ["$aadharFrontUrl", ""],
                      },
                      "",
                    ],
                  },
                  1,
                  0,
                ],
              },
            },

            missingAadharBack: {
              $sum: {
                $cond: [
                  {
                    $eq: [
                      {
                        $ifNull: ["$aadharBackUrl", ""],
                      },
                      "",
                    ],
                  },
                  1,
                  0,
                ],
              },
            },

            completeAadharMissing: {
              $sum: {
                $cond: [
                  {
                    $or: [
                      {
                        $eq: [
                          {
                            $ifNull: ["$aadharNumber", ""],
                          },
                          "",
                        ],
                      },
                      {
                        $eq: [
                          {
                            $ifNull: ["$aadharFrontUrl", ""],
                          },
                          "",
                        ],
                      },
                      {
                        $eq: [
                          {
                            $ifNull: ["$aadharBackUrl", ""],
                          },
                          "",
                        ],
                      },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },

            completeAadhar: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      {
                        $ne: [
                          {
                            $ifNull: ["$aadharNumber", ""],
                          },
                          "",
                        ],
                      },
                      {
                        $ne: [
                          {
                            $ifNull: ["$aadharFrontUrl", ""],
                          },
                          "",
                        ],
                      },
                      {
                        $ne: [
                          {
                            $ifNull: ["$aadharBackUrl", ""],
                          },
                          "",
                        ],
                      },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),

      // ==================================================
      // DOCUMENT STATISTICS
      // ==================================================

      StudentProfile.aggregate([
        {
          $match: baseMatch,
        },

        {
          $unwind: {
            path: "$documents",
            preserveNullAndEmptyArrays: true,
          },
        },

        {
          $group: {
            _id: "$documents.type",

            count: {
              $sum: {
                $cond: [
                  {
                    $ne: ["$documents", null],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),
    ]);

  const overallData = overall[0] || {
    totalStudents: 0,
    activeStudents: 0,
    leftStudents: 0,
    graduatedStudents: 0,
    verifiedProfiles: 0,
    pendingProfiles: 0,
  };

  const aadharData = missingAadhar[0] || {
    total: 0,
    missingAadharNumber: 0,
    missingAadharFront: 0,
    missingAadharBack: 0,
    completeAadharMissing: 0,
    completeAadhar: 0,
  };

  // ------------------------------------------------------
  // DOCUMENT COUNT
  // ------------------------------------------------------

  const documentCounts = {};

  for (const item of documentStatistics) {
    if (item._id) {
      documentCounts[item._id] = item.count;
    }
  }

  // ------------------------------------------------------
  // REQUIRED DOCUMENT TYPES
  // ------------------------------------------------------

  const requiredDocumentTypes = StudentProfile.DOCUMENT_TYPES.filter(
    (type) => type !== "OTHER",
  );

  const missingDocumentCounts = {};

  for (const type of requiredDocumentTypes) {
    missingDocumentCounts[type] = Math.max(
      overallData.totalStudents - (documentCounts[type] || 0),
      0,
    );
  }

  return res.json(
    new ApiResponse(
      200,
      {
        overview: overallData,

        aadhar: {
          totalStudents: aadharData.total,

          complete: aadharData.completeAadhar,

          missing: aadharData.completeAadharMissing,

          missingNumber: aadharData.missingAadharNumber,

          missingFront: aadharData.missingAadharFront,

          missingBack: aadharData.missingAadharBack,
        },

        classes: classWise,

        documents: {
          uploaded: documentCounts,

          missing: missingDocumentCounts,
        },
      },
      "Student statistics fetched successfully",
    ),
  );
});

// ======================================================
// GET STUDENTS WITH MISSING DOCUMENT
//
// Examples:
//
// /students/missing-documents?type=BIRTH_CERTIFICATE
// /students/missing-documents?type=MARKSHEET&classId=xxx
// /students/missing-documents?type=CASTE_CERTIFICATE&page=1&limit=20
// ======================================================

exports.getStudentsWithMissingDocument = asyncHandler(async (req, res) => {
  const {
    type,
    classId = "",
    academicYear = "",
    page: pageQuery = 1,
    limit: limitQuery = 20,
  } = req.query;

  if (!type || !StudentProfile.DOCUMENT_TYPES.includes(type)) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          400,
          null,
          `Valid document type is required. Allowed: ${StudentProfile.DOCUMENT_TYPES.join(
            ", ",
          )}`,
        ),
      );
  }

  const page = Math.max(Number.parseInt(pageQuery, 10) || 1, 1);

  const limit = Math.min(
    Math.max(Number.parseInt(limitQuery, 10) || 20, 1),
    100,
  );

  const match = {
    institutionType: "SCHOOL",
  };

  if (classId) {
    if (!mongoose.Types.ObjectId.isValid(classId)) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Invalid class ID"));
    }

    match.class = new mongoose.Types.ObjectId(classId);
  }

  if (academicYear.trim()) {
    match.academicYear = academicYear.trim();
  }

  // ----------------------------------------------------
  // OTHER DOCUMENT
  //
  // OTHER is not a fixed required document.
  // So missing OTHER is not meaningful.
  // ----------------------------------------------------

  if (type === "OTHER") {
    return res
      .status(400)
      .json(
        new ApiResponse(
          400,
          null,
          "OTHER cannot be used as a required missing document type",
        ),
      );
  }

  const skip = (page - 1) * limit;

  const pipeline = [
    {
      $match: match,
    },

    {
      $match: {
        documents: {
          $not: {
            $elemMatch: {
              type,
            },
          },
        },
      },
    },

    {
      $lookup: {
        from: "users",
        localField: "user",
        foreignField: "_id",
        as: "user",
      },
    },

    {
      $unwind: {
        path: "$user",
        preserveNullAndEmptyArrays: true,
      },
    },

    {
      $lookup: {
        from: "classes",
        localField: "class",
        foreignField: "_id",
        as: "class",
      },
    },

    {
      $unwind: {
        path: "$class",
        preserveNullAndEmptyArrays: true,
      },
    },

    // FIX: "section" was being read off the CLASS document
    // ($class.section), which has no such field — a class's sections
    // live in a separate collection, referenced from this student's
    // OWN `section` field, not embedded on Class. That projection
    // always came back undefined. Looking up the real Section
    // document via this student's section field instead.
    {
      $lookup: {
        from: "sections",
        localField: "section",
        foreignField: "_id",
        as: "section",
      },
    },

    {
      $unwind: {
        path: "$section",
        preserveNullAndEmptyArrays: true,
      },
    },

    {
      $project: {
        _id: 1,

        rollNumber: 1,

        academicYear: 1,

        status: 1,

        profileStatus: 1,

        profilePhoto: 1,

        user: {
          _id: "$user._id",
          name: "$user.name",
          email: "$user.email",
        },

        class: {
          _id: "$class._id",
          className: "$class.className",
          section: "$section.name",
        },
      },
    },

    {
      $sort: {
        rollNumber: 1,
      },
    },

    {
      $facet: {
        students: [
          {
            $skip: skip,
          },
          {
            $limit: limit,
          },
        ],

        total: [
          {
            $count: "count",
          },
        ],
      },
    },
  ];

  const result = await StudentProfile.aggregate(pipeline);

  const data = result[0] || {
    students: [],
    total: [],
  };

  const total = data.total[0]?.count || 0;

  const totalPages = Math.ceil(total / limit);

  return res.json(
    new ApiResponse(
      200,
      {
        documentType: type,

        students: data.students,

        pagination: {
          page,
          limit,
          total,
          totalPages,

          hasNextPage: page < totalPages,

          hasPrevPage: page > 1,
        },
      },
      "Students with missing document fetched successfully",
    ),
  );
});
// ======================================================
// GET STUDENTS WITH MISSING AADHAAR
//
// Examples:
//
// /students/missing-aadhar
// /students/missing-aadhar?classId=xxx
// /students/missing-aadhar?type=NUMBER
// /students/missing-aadhar?type=FRONT
// /students/missing-aadhar?type=BACK
// /students/missing-aadhar?type=ANY
// ======================================================

exports.getStudentsWithMissingAadhar = asyncHandler(async (req, res) => {
  const {
    classId = "",
    type = "ANY",
    page: pageQuery = 1,
    limit: limitQuery = 20,
  } = req.query;

  const allowedTypes = ["ANY", "NUMBER", "FRONT", "BACK"];

  if (!allowedTypes.includes(type)) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          400,
          null,
          `type must be one of: ${allowedTypes.join(", ")}`,
        ),
      );
  }

  const page = Math.max(Number.parseInt(pageQuery, 10) || 1, 1);

  const limit = Math.min(
    Math.max(Number.parseInt(limitQuery, 10) || 20, 1),
    100,
  );

  const filter = {
    institutionType: "SCHOOL",
  };

  if (classId) {
    if (!mongoose.Types.ObjectId.isValid(classId)) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Invalid class ID"));
    }

    filter.class = classId;
  }

  const empty = (field) => ({
    $or: [{ [field]: { $exists: false } }, { [field]: null }, { [field]: "" }],
  });

  // ----------------------------------------------------
  // WHAT IS MISSING?
  // ----------------------------------------------------

  if (type === "NUMBER") {
    Object.assign(filter, empty("aadharNumber"));
  }

  if (type === "FRONT") {
    Object.assign(filter, empty("aadharFrontUrl"));
  }

  if (type === "BACK") {
    Object.assign(filter, empty("aadharBackUrl"));
  }

  if (type === "ANY") {
    filter.$or = [
      empty("aadharNumber"),
      empty("aadharFrontUrl"),
      empty("aadharBackUrl"),
    ];
  }

  const skip = (page - 1) * limit;

  // FIX: .populate("class", "className section") was selecting a
  // `section` field that doesn't exist on the Class schema at all — a
  // class's sections are a separate Section collection, referenced
  // from StudentProfile's OWN `section` field, not embedded on Class.
  // That always came back undefined, so the frontend's class/section
  // label for every row in this report silently read "ClassName -
  // undefined". Populating StudentProfile.section directly instead.
  const [students, total] = await Promise.all([
    StudentProfile.find(filter)
      .select(
        [
          "user",
          "class",
          "section",
          "rollNumber",
          "academicYear",
          "status",
          "profileStatus",
          "aadharNumber",
          "aadharFrontUrl",
          "aadharBackUrl",
          "profilePhoto",
        ].join(" "),
      )
      .populate("user", "name email isActive")
      .populate("class", "className")
      .populate("section", "name")
      .sort({
        rollNumber: 1,
      })
      .skip(skip)
      .limit(limit)
      .lean(),

    StudentProfile.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limit);

  return res.json(
    new ApiResponse(
      200,
      {
        type,

        students,

        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      },
      "Students with missing Aadhaar fetched successfully",
    ),
  );
});

exports.updateStudentCredentials = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const { email, password } = req.body;

  if (!isValidObjectId(studentId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid student ID"));
  }

  const student = await StudentProfile.findById(studentId).select("user");

  if (!student) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Student not found"));
  }

  const user = await User.findById(student.user);

  if (!user) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Student user not found"));
  }

  // ====================================================
  // EMAIL UPDATE
  // ====================================================

  if (email) {
    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: user._id },
    }).select("_id");

    if (existingUser) {
      return res
        .status(409)
        .json(new ApiResponse(409, null, "Email already exists"));
    }

    user.email = normalizedEmail;
  }

  // ====================================================
  // PASSWORD UPDATE — hashed, kabhi plaintext nahi
  // ====================================================

  if (password) {
    user.password = await hashPassword(password);
  }

  if (!email && !password) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "email or password is required"));
  }

  await user.save();

  return res.json(
    new ApiResponse(200, null, "Student credentials updated successfully"),
  );
});

// ======================================================
// UPLOAD MY AADHAR — SELF SERVICE
// ======================================================

exports.uploadMyAadhar = asyncHandler(async (req, res) => {
  const frontFile = req.files?.aadharFront?.[0];
  const backFile = req.files?.aadharBack?.[0];

  if (!frontFile && !backFile) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          400,
          null,
          "Upload at least one of: aadharFront, aadharBack",
        ),
      );
  }

  const profile = await StudentProfile.findOne({ user: req.user._id });

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Student profile not found"));
  }

  if (profile.profileStatus === "VERIFIED") {
    return res
      .status(403)
      .json(
        new ApiResponse(
          403,
          null,
          "Your profile has been verified and locked. Only admin can update it.",
        ),
      );
  }

  const oldFrontPublicId = profile.aadharFrontPublicId;
  const oldBackPublicId = profile.aadharBackPublicId;

  const uploadedNewFiles = [];

  try {
    let frontResult = null;
    let backResult = null;

    if (frontFile) {
      frontResult = await uploadToCloudinary(frontFile, {
        folder: "school-website/aadhar-cards/students",
        resourceType: "auto",
      });

      uploadedNewFiles.push(frontResult.public_id);
    }

    if (backFile) {
      backResult = await uploadToCloudinary(backFile, {
        folder: "school-website/aadhar-cards/students",
        resourceType: "auto",
      });

      uploadedNewFiles.push(backResult.public_id);
    }

    if (frontResult) {
      profile.aadharFrontUrl = frontResult.secure_url;
      profile.aadharFrontPublicId = frontResult.public_id;
    }

    if (backResult) {
      profile.aadharBackUrl = backResult.secure_url;
      profile.aadharBackPublicId = backResult.public_id;
    }

    await profile.save();

    const oldFiles = [];

    if (frontResult && oldFrontPublicId) oldFiles.push(oldFrontPublicId);
    if (backResult && oldBackPublicId) oldFiles.push(oldBackPublicId);

    for (const publicId of oldFiles) {
      try {
        await deleteFromCloudinary(publicId);
      } catch (error) {
        console.error(`Failed to delete old Aadhar file: ${publicId}`, error);
      }
    }

    return res.json(
      new ApiResponse(
        200,
        {
          aadharFrontUrl: profile.aadharFrontUrl,
          aadharBackUrl: profile.aadharBackUrl,
        },
        "Aadhar card uploaded successfully",
      ),
    );
  } catch (error) {
    for (const publicId of uploadedNewFiles) {
      try {
        await deleteFromCloudinary(publicId);
      } catch (cleanupError) {
        console.error(
          `Failed to cleanup Cloudinary file: ${publicId}`,
          cleanupError,
        );
      }
    }

    throw error;
  }
});
