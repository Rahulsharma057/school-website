const mongoose = require("mongoose");

const User = require("../models/User");
const TeacherProfile = require("../models/TeacherProfile");
const Class = require("../models/Class");
const Section = require("../models/Section");

const { hashPassword } = require("../services/authService");
const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");

const uploadToCloudinary = require("../utils/uploadToCloudinary");

// ======================================================
// NESTED FIELD KEYS
// ======================================================

const NESTED_FIELD_KEYS = {
  emergencyContact: ["name", "phone", "relation"],

  address: ["street", "city", "state", "pincode"],
};

// ======================================================
// COMMON POPULATE
// ======================================================

const TEACHER_POPULATE = [
  {
    path: "user",
    select: "name email role phone isActive createdAt",
  },
  {
    path: "school",
    select: "name address.city",
  },
];

// ======================================================
// ATTACH classTeacherOf (SINGLE PROFILE)
//
// FIX: a class-teacher assignment lives on Class.classTeacher ONLY for
// a class with NO sections — for any sectioned class (the normal case:
// "Class 5 - A", "Class 5 - B" ...) it lives on Section.sectionTeacher
// instead (see teacherAssignmentController's sync logic). This used to
// check Class.classTeacher only, so a section's class-teacher never
// saw their class on their own profile or the admin's teacher view.
// ======================================================

async function attachClassTeacherOf(profile) {
  if (!profile) return profile;

  const plain = profile.toObject ? profile.toObject() : profile;

  const userId = plain.user?._id || plain.user;

  const classTeacherOf = userId
    ? await findClassTeacherOf(userId)
    : null;

  return {
    ...plain,
    classTeacherOf,
  };
}

async function findClassTeacherOf(userId) {
  const classDoc = await Class.findOne({ classTeacher: userId })
    .select("className")
    .lean();

  if (classDoc) {
    return { id: classDoc._id, className: classDoc.className };
  }

  const sectionDoc = await Section.findOne({ sectionTeacher: userId })
    .select("name class")
    .populate("class", "className")
    .lean();

  if (sectionDoc?.class) {
    return {
      id: sectionDoc.class._id,
      className: sectionDoc.class.className,
      sectionId: sectionDoc._id,
      sectionName: sectionDoc.name,
    };
  }

  return null;
}

// ======================================================
// ATTACH classTeacherOf (LIST)
// ======================================================

async function attachClassTeacherOfBulk(profiles) {
  const userIds = profiles
    .map((p) => (p.user?._id || p.user)?.toString())
    .filter(Boolean);

  const [classes, sections] = await Promise.all([
    Class.find({ classTeacher: { $in: userIds } })
      .select("className classTeacher")
      .lean(),
    Section.find({ sectionTeacher: { $in: userIds } })
      .select("name class sectionTeacher")
      .populate("class", "className")
      .lean(),
  ]);

  const classTeacherOfByTeacher = new Map(
    classes.map((c) => [
      String(c.classTeacher),
      { id: c._id, className: c.className },
    ]),
  );

  sections.forEach((s) => {
    if (!s.class) return;

    classTeacherOfByTeacher.set(String(s.sectionTeacher), {
      id: s.class._id,
      className: s.class.className,
      sectionId: s._id,
      sectionName: s.name,
    });
  });

  return profiles.map((profile) => {
    const plain = profile.toObject ? profile.toObject() : profile;
    const userId = String(plain.user?._id || plain.user || "");

    return {
      ...plain,
      classTeacherOf: classTeacherOfByTeacher.get(userId) || null,
    };
  });
}

// ======================================================
// VALIDATION HELPERS
// ======================================================

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PHONE_REGEX = /^[6-9]\d{9}$/;

const PINCODE_REGEX = /^[1-9]\d{5}$/;

const AADHAR_REGEX = /^\d{12}$/;

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

const ALLOWED_EMPLOYMENT_TYPES = [
  "FULL_TIME",
  "PART_TIME",
  "CONTRACT",
  "GUEST",
];

const ALLOWED_STATUS = ["ACTIVE", "LEFT"];

const ALLOWED_PROFILE_STATUS = ["PENDING", "SUBMITTED", "VERIFIED", "REJECTED"];

const ALLOWED_CATEGORY = ["", "GENERAL", "OBC", "SC", "ST", "EWS"];

const ALLOWED_GENDER = ["", "MALE", "FEMALE", "OTHER"];

const ALLOWED_BLOOD_GROUP = [
  "",
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
];

const ALLOWED_MARITAL_STATUS = ["", "SINGLE", "MARRIED", "DIVORCED", "WIDOWED"];

function isValidDate(value) {
  if (!value) return true;

  const date = new Date(value);

  return !Number.isNaN(date.getTime());
}

function validatePhone(value, fieldName = "phone") {
  if (!value) return null;

  if (!PHONE_REGEX.test(String(value).trim())) {
    return `${fieldName} must be a valid 10-digit Indian mobile number`;
  }

  return null;
}

// ======================================================
// NORMALIZE IDENTITY / CONTACT FIELDS
// ======================================================

function normalizeTeacherData(data = {}) {
  if (data.aadharNumber) {
    data.aadharNumber = String(data.aadharNumber).replace(/\s+/g, "");
  }

  if (data.phone) {
    data.phone = String(data.phone).trim();
  }

  if (data.alternatePhone) {
    data.alternatePhone = String(data.alternatePhone).trim();
  }

  if (data.emergencyContact?.phone) {
    data.emergencyContact.phone = String(data.emergencyContact.phone).trim();
  }

  if (data.panNumber) {
    data.panNumber = String(data.panNumber).trim().toUpperCase();
  }

  if (data.ifsc) {
    data.ifsc = String(data.ifsc).trim().toUpperCase();
  }

  if (data.subjects !== undefined) {
    if (typeof data.subjects === "string") {
      data.subjects = data.subjects
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }

  return data;
}

function validateTeacherData(data = {}, { create = false } = {}) {
  const errors = [];

  if (create) {
    if (!data.name || !String(data.name).trim()) {
      errors.push("Name is required");
    }

    if (!data.email || !String(data.email).trim()) {
      errors.push("Email is required");
    }

    if (!data.password || String(data.password).length < 6) {
      errors.push("Password must be at least 6 characters");
    }
  }

  if (data.email && !EMAIL_REGEX.test(String(data.email).trim())) {
    errors.push("Invalid email address");
  }

  if (
    data.personalEmail &&
    !EMAIL_REGEX.test(String(data.personalEmail).trim())
  ) {
    errors.push("Invalid personal email address");
  }

  const phoneError = validatePhone(data.phone, "Phone");
  if (phoneError) errors.push(phoneError);

  const alternatePhoneError = validatePhone(
    data.alternatePhone,
    "Alternate phone",
  );

  if (alternatePhoneError) {
    errors.push(alternatePhoneError);
  }

  if (data.emergencyContact?.phone) {
    const emergencyPhoneError = validatePhone(
      data.emergencyContact.phone,
      "Emergency contact phone",
    );

    if (emergencyPhoneError) {
      errors.push(emergencyPhoneError);
    }
  }

  if (
    data.employmentType &&
    !ALLOWED_EMPLOYMENT_TYPES.includes(data.employmentType)
  ) {
    errors.push("Invalid employment type");
  }

  if (data.status && !ALLOWED_STATUS.includes(data.status)) {
    errors.push("Invalid teacher status");
  }

  if (
    data.profileStatus &&
    !ALLOWED_PROFILE_STATUS.includes(data.profileStatus)
  ) {
    errors.push("Invalid profile status");
  }

  if (
    data.experienceYears !== undefined &&
    data.experienceYears !== null &&
    data.experienceYears !== ""
  ) {
    const experience = Number(data.experienceYears);

    if (Number.isNaN(experience) || experience < 0 || experience > 60) {
      errors.push("Experience years must be between 0 and 60");
    }
  }

  if (data.address?.pincode) {
    if (!PINCODE_REGEX.test(String(data.address.pincode).trim())) {
      errors.push("Invalid address pincode");
    }
  }

  if (data.aadharNumber) {
    if (!AADHAR_REGEX.test(String(data.aadharNumber).replace(/\s/g, ""))) {
      errors.push("Aadhar number must contain exactly 12 digits");
    }
  }

  if (data.panNumber) {
    if (!PAN_REGEX.test(String(data.panNumber).trim().toUpperCase())) {
      errors.push("Invalid PAN number");
    }
  }

  if (data.ifsc) {
    if (!IFSC_REGEX.test(String(data.ifsc).trim().toUpperCase())) {
      errors.push("Invalid IFSC code");
    }
  }

  if (
    data.category !== undefined &&
    !ALLOWED_CATEGORY.includes(data.category)
  ) {
    errors.push("Invalid category");
  }

  if (data.gender !== undefined && !ALLOWED_GENDER.includes(data.gender)) {
    errors.push("Invalid gender");
  }

  if (
    data.bloodGroup !== undefined &&
    !ALLOWED_BLOOD_GROUP.includes(data.bloodGroup)
  ) {
    errors.push("Invalid blood group");
  }

  if (
    data.maritalStatus !== undefined &&
    !ALLOWED_MARITAL_STATUS.includes(data.maritalStatus)
  ) {
    errors.push("Invalid marital status");
  }

  if (data.joiningDate && !isValidDate(data.joiningDate)) {
    errors.push("Invalid joining date");
  }

  if (data.dateOfBirth && !isValidDate(data.dateOfBirth)) {
    errors.push("Invalid date of birth");
  }

  if (data.leftDate && !isValidDate(data.leftDate)) {
    errors.push("Invalid left date");
  }

  if (data.dateOfBirth) {
    const dob = new Date(data.dateOfBirth);

    if (dob > new Date()) {
      errors.push("Date of birth cannot be in the future");
    }
  }

  if (data.school !== undefined && data.school !== null && data.school !== "") {
    if (!mongoose.Types.ObjectId.isValid(data.school)) {
      errors.push("Invalid school");
    }
  }

  return errors;
}

// ======================================================
// DUPLICATE-KEY ERROR MESSAGE
// ======================================================

const DUPLICATE_FIELD_LABELS = {
  email: "Email",
  user: "This user",
  employeeId: "Employee ID",
  aadharNumber: "Aadhar number",
  panNumber: "PAN number",
};

function duplicateKeyMessage(error) {
  const field = error?.keyPattern ? Object.keys(error.keyPattern)[0] : null;

  const label = DUPLICATE_FIELD_LABELS[field] || "This value";

  return `${label} is already in use by another teacher`;
}

// ======================================================
// PICK ALLOWED UPDATES
// ======================================================

function pickAllowedUpdates(body = {}, allowedFields = []) {
  const updates = {};

  for (const field of allowedFields) {
    if (!Object.prototype.hasOwnProperty.call(body, field)) {
      continue;
    }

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
// CREATE TEACHER
// SUPER_ADMIN / ADMIN / PRINCIPAL
// ======================================================

exports.createTeacher = asyncHandler(async (req, res) => {
  normalizeTeacherData(req.body);

  const {
    name,
    email,
    password,
    school,

    qualification,
    specialization,
    employmentType,
    previousInstitutions,
    subjects,

    address,
    phone,
    alternatePhone,
    personalEmail,
    emergencyContact,

    employeeId,
    joiningDate,
    experienceYears,

    aadharNumber,
    panNumber,
    nationality,
    category,
    religion,
    dateOfBirth,
    gender,
    bloodGroup,
    maritalStatus,

    bankAccount,
    ifsc,
    bankName,
    accountHolderName,
  } = req.body;

  const validationErrors = validateTeacherData(req.body, { create: true });

  if (validationErrors.length > 0) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, validationErrors.join(", ")));
  }

  if (
    previousInstitutions !== undefined &&
    !Array.isArray(previousInstitutions)
  ) {
    return res
      .status(400)
      .json(
        new ApiResponse(400, null, "previousInstitutions must be an array"),
      );
  }

  const normalizedEmail = String(email).trim().toLowerCase();

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    }).session(session);

    if (existingUser) {
      await session.abortTransaction();

      return res
        .status(400)
        .json(new ApiResponse(400, null, "Email already registered"));
    }

    const hashedPassword = await hashPassword(password);

    const newUser = await User.create(
      [
        {
          name: String(name).trim(),
          email: normalizedEmail,
          password: hashedPassword,
          role: "TEACHER",
          createdBy: req.user._id,
          isActive: true,
        },
      ],
      { session },
    );

    const createdUser = newUser[0];

    const newProfile = await TeacherProfile.create(
      [
        {
          user: createdUser._id,

          school: school || null,

          qualification: qualification || "",
          specialization: specialization || "",
          employmentType: employmentType || "FULL_TIME",
          subjects: Array.isArray(subjects) ? subjects : [],

          previousInstitutions: Array.isArray(previousInstitutions)
            ? previousInstitutions
            : [],

          address: address || {},
          phone: phone || "",
          alternatePhone: alternatePhone || "",
          personalEmail: personalEmail || "",
          emergencyContact: emergencyContact || {},

          employeeId: employeeId || "",
          joiningDate: joiningDate || null,
          experienceYears: Number(experienceYears) || 0,

          aadharNumber: aadharNumber || "",
          panNumber: panNumber || "",
          nationality: nationality || "Indian",
          category: category || "",
          religion: religion || "",
          dateOfBirth: dateOfBirth || null,
          gender: gender || "",
          bloodGroup: bloodGroup || "",
          maritalStatus: maritalStatus || "",

          bankAccount: bankAccount || "",
          ifsc: ifsc || "",
          bankName: bankName || "",
          accountHolderName: accountHolderName || "",

          status: "ACTIVE",
          profileStatus: "PENDING",
        },
      ],
      { session },
    );

    await session.commitTransaction();

    createdUser.password = undefined;

    return res
      .status(201)
      .json(
        new ApiResponse(
          201,
          { user: createdUser, profile: newProfile[0] },
          "Teacher created successfully",
        ),
      );
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    if (error?.code === 11000) {
      return res
        .status(409)
        .json(new ApiResponse(409, null, duplicateKeyMessage(error)));
    }

    throw error;
  } finally {
    await session.endSession();
  }
});

// ======================================================
// GET MY TEACHER PROFILE
// ======================================================

exports.getMyTeacherProfile = asyncHandler(async (req, res) => {
  const profile = await TeacherProfile.findOne({
    user: req.user._id,
  }).populate(TEACHER_POPULATE);

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Teacher profile not found"));
  }

  const enriched = await attachClassTeacherOf(profile);

  return res.json(
    new ApiResponse(200, enriched, "Teacher profile fetched successfully"),
  );
});

// ======================================================
// TEACHER SELF UPDATE
// ======================================================

exports.updateMyTeacherProfile = asyncHandler(async (req, res) => {
  const existingProfile = await TeacherProfile.findOne({ user: req.user._id });

  if (!existingProfile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Teacher profile not found"));
  }

  if (existingProfile.profileStatus === "VERIFIED") {
    return res
      .status(403)
      .json(
        new ApiResponse(
          403,
          null,
          "Your profile has been verified. Contact the school office to request changes.",
        ),
      );
  }

  normalizeTeacherData(req.body);

  const validationErrors = validateTeacherData(req.body);

  if (validationErrors.length > 0) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, validationErrors.join(", ")));
  }

  const updates = pickAllowedUpdates(
    req.body,
    TeacherProfile.SELF_EDITABLE_FIELDS,
  );

  if (Object.keys(updates).length === 0) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "No editable fields provided"));
  }

  if (updates.bio !== undefined && String(updates.bio).length > 300) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Bio cannot exceed 300 characters"));
  }

  if (existingProfile.profileStatus === "PENDING") {
    updates.profileStatus = "SUBMITTED";
  }

  let profile;

  try {
    profile = await TeacherProfile.findOneAndUpdate(
      { user: req.user._id },
      { $set: updates },
      { new: true, runValidators: true },
    ).populate(TEACHER_POPULATE);
  } catch (error) {
    if (error?.code === 11000) {
      return res
        .status(409)
        .json(new ApiResponse(409, null, duplicateKeyMessage(error)));
    }

    throw error;
  }

  const enriched = await attachClassTeacherOf(profile);

  return res.json(
    new ApiResponse(200, enriched, "Profile updated successfully"),
  );
});

// ======================================================
// ADMIN UPDATE TEACHER
// SUPER_ADMIN / ADMIN / PRINCIPAL
// ======================================================

exports.updateTeacherByAdmin = asyncHandler(async (req, res) => {
  const { teacherId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(teacherId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid teacher ID"));
  }

  normalizeTeacherData(req.body);

  const validationErrors = validateTeacherData(req.body);

  if (validationErrors.length > 0) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, validationErrors.join(", ")));
  }

  if (
    req.body.previousInstitutions !== undefined &&
    !Array.isArray(req.body.previousInstitutions)
  ) {
    return res
      .status(400)
      .json(
        new ApiResponse(400, null, "previousInstitutions must be an array"),
      );
  }

  const updates = pickAllowedUpdates(
    req.body,
    TeacherProfile.ADMIN_ONLY_FIELDS,
  );

  if (Object.keys(updates).length === 0) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "No admin-editable fields provided"));
  }

  if (updates.status === "ACTIVE") {
    updates.leftDate = null;
    updates.leftReason = "";
  }

  if (updates.status === "LEFT") {
    if (!updates.leftDate) {
      updates.leftDate = new Date();
    }
  }

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const profile = await TeacherProfile.findByIdAndUpdate(
      teacherId,
      { $set: updates },
      { new: true, runValidators: true, session },
    );

    if (!profile) {
      await session.abortTransaction();

      return res
        .status(404)
        .json(new ApiResponse(404, null, "Teacher profile not found"));
    }

    if (updates.status === "LEFT") {
      await User.findByIdAndUpdate(
        profile.user,
        { isActive: false },
        { session },
      );
    }

    if (updates.status === "ACTIVE") {
      await User.findByIdAndUpdate(
        profile.user,
        { isActive: true },
        { session },
      );
    }

    await session.commitTransaction();

    const populated = await TeacherProfile.findById(profile._id).populate(
      TEACHER_POPULATE,
    );

    const enriched = await attachClassTeacherOf(populated);

    return res.json(
      new ApiResponse(200, enriched, "Teacher updated successfully"),
    );
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    if (error?.code === 11000) {
      return res
        .status(409)
        .json(new ApiResponse(409, null, duplicateKeyMessage(error)));
    }

    throw error;
  } finally {
    await session.endSession();
  }
});

// ======================================================
// GET ALL TEACHERS
// ADMIN / PRINCIPAL / SUPER_ADMIN
// ======================================================

exports.getAllTeachers = asyncHandler(async (req, res) => {
  const teachers = await TeacherProfile.find()
    .populate(TEACHER_POPULATE)
    .sort({ createdAt: -1 });

  const enriched = await attachClassTeacherOfBulk(teachers);

  return res.json(
    new ApiResponse(200, enriched, "Teachers fetched successfully"),
  );
});

// ======================================================
// GET TEACHER BY ID
// ======================================================

exports.getTeacherById = asyncHandler(async (req, res) => {
  const { teacherId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(teacherId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid teacher ID"));
  }

  const profile =
    await TeacherProfile.findById(teacherId).populate(TEACHER_POPULATE);

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Teacher profile not found"));
  }

  const enriched = await attachClassTeacherOf(profile);

  return res.json(
    new ApiResponse(200, enriched, "Teacher profile fetched successfully"),
  );
});

// ======================================================
// TEACHER DOCUMENT TYPES
// ======================================================

const ALLOWED_DOCUMENTS = [
  "aadharCard",
  "panCard",
  "resume",
  "passbook",
  "degreeCertificates",
  "experienceCertificates",
  "offerLetter",
  "joiningLetter",
  "appointmentLetter",
  "otherDocuments",
];

const ARRAY_DOCUMENT_TYPES = [
  "degreeCertificates",
  "experienceCertificates",
  "otherDocuments",
];

const SINGLE_DOCUMENT_LABELS = {
  aadharCard: "Aadhar Card",
  panCard: "PAN Card",
  resume: "Resume",
  passbook: "Bank Passbook",
  offerLetter: "Offer Letter",
  joiningLetter: "Joining Letter",
  appointmentLetter: "Appointment Letter",
};

// ======================================================
// APPLY DOCUMENT UPLOAD
// FIX: new — shared logic extracted so the admin upload and the
// self-service upload can't drift out of sync with each other (they
// previously had two separate, slightly different implementations of
// the same type-branching).
// ======================================================

function applyDocumentUpload(
  profile,
  { documentType, documentName, file, uploadedBy },
) {
  const commonDocFields = {
    url: file.secure_url,
    originalName: file.originalName || "",
    uploadedBy,
    uploadedAt: new Date(),
  };

  if (
    documentType === "degreeCertificates" ||
    documentType === "experienceCertificates"
  ) {
    if (!Array.isArray(profile.documents[documentType])) {
      profile.documents[documentType] = [];
    }
    profile.documents[documentType].push(commonDocFields);
  } else if (documentType === "otherDocuments") {
    if (!Array.isArray(profile.documents.otherDocuments)) {
      profile.documents.otherDocuments = [];
    }
    profile.documents.otherDocuments.push({
      name: String(documentName).trim(),
      ...commonDocFields,
    });
  } else {
    profile.documents[documentType] = commonDocFields;
  }

  return commonDocFields;
}

// ======================================================
// UPLOAD TEACHER DOCUMENT (ADMIN, single slot)
// ======================================================

exports.uploadTeacherDocument = asyncHandler(async (req, res) => {
  const { teacherId } = req.params;

  const { documentType, documentName } = req.body;

  if (!mongoose.Types.ObjectId.isValid(teacherId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid teacher ID"));
  }

  if (!documentType || !ALLOWED_DOCUMENTS.includes(documentType)) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          400,
          null,
          `Invalid document type. Allowed: ${ALLOWED_DOCUMENTS.join(", ")}`,
        ),
      );
  }

  if (
    documentType === "otherDocuments" &&
    (!documentName || !String(documentName).trim())
  ) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          400,
          null,
          "documentName is required for otherDocuments",
        ),
      );
  }

  if (!req.file) {
    return res.status(400).json(new ApiResponse(400, null, "No file uploaded"));
  }

  const profile = await TeacherProfile.findById(teacherId);

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Teacher profile not found"));
  }

  const result = await uploadToCloudinary(req.file, {
    folder: `school-website/teacher-documents/${documentType}`,
    resourceType: "auto",
  });

  const saved = applyDocumentUpload(profile, {
    documentType,
    documentName,
    file: {
      secure_url: result.secure_url,
      originalName: req.file.originalname,
    },
    uploadedBy: req.user._id,
  });

  await profile.save();

  return res.status(201).json(
    new ApiResponse(
      201,
      {
        documentType,
        url: saved.url,
        uploadedAt: saved.uploadedAt,
        profile: profile.documents,
      },
      "Teacher document uploaded successfully",
    ),
  );
});

// ======================================================
// DELETE TEACHER DOCUMENT (ADMIN)
// ======================================================

exports.deleteTeacherDocument = asyncHandler(async (req, res) => {
  const { teacherId, documentType, documentId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(teacherId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid teacher ID"));
  }

  if (!ALLOWED_DOCUMENTS.includes(documentType)) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          400,
          null,
          `Invalid document type. Allowed: ${ALLOWED_DOCUMENTS.join(", ")}`,
        ),
      );
  }

  const isArrayType = ARRAY_DOCUMENT_TYPES.includes(documentType);

  if (isArrayType && !mongoose.Types.ObjectId.isValid(documentId || "")) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          400,
          null,
          "A valid documentId is required for this document type",
        ),
      );
  }

  const profile = await TeacherProfile.findById(teacherId);

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Teacher profile not found"));
  }

  if (isArrayType) {
    const subdoc = profile.documents[documentType]?.id?.(documentId);

    if (!subdoc) {
      return res
        .status(404)
        .json(new ApiResponse(404, null, "Document not found"));
    }

    subdoc.deleteOne();
  } else {
    if (!profile.documents[documentType]) {
      return res
        .status(404)
        .json(new ApiResponse(404, null, "Document not found"));
    }

    profile.documents[documentType] = null;
  }

  await profile.save();

  return res.json(
    new ApiResponse(
      200,
      { documents: profile.documents },
      "Document removed successfully",
    ),
  );
});

// ======================================================
// MY DOCUMENTS — teacher self-service
// ======================================================

exports.getMyTeacherDocuments = asyncHandler(async (req, res) => {
  const profile = await TeacherProfile.findOne({ user: req.user._id }).select(
    "documents",
  );

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Teacher profile not found"));
  }

  return res.json(
    new ApiResponse(200, profile.documents, "Documents fetched successfully"),
  );
});

// ======================================================
// UPLOAD MY TEACHER DOCUMENT — self-service
// FIX: previously this ALWAYS filed the upload into the catch-all
// `otherDocuments` bucket with just a free-text label, regardless of
// what the file actually was — there was no way for a teacher to say
// "this is my Aadhar card" / "this is my resume". Now takes the same
// `documentType` the admin-side upload uses (aadharCard, panCard,
// resume, degreeCertificates, experienceCertificates, offerLetter,
// joiningLetter, appointmentLetter, otherDocuments) via the shared
// applyDocumentUpload() helper, so a self-uploaded Aadhar card actually
// lands in `documents.aadharCard`, a degree certificate in
// `documents.degreeCertificates`, etc., and shows up correctly labeled
// wherever the profile is displayed.
//
// ⚠️ Route/body shape: single file per request under "file" (not
// "files"), plus a `documentType` field, plus `documentName` when
// documentType is "otherDocuments" — matching the admin upload's shape
// exactly so both can share one multer config and one frontend
// component if desired.
// ======================================================

exports.uploadMyTeacherDocument = asyncHandler(async (req, res) => {
  const { documentType, documentName } = req.body;

  if (!documentType || !ALLOWED_DOCUMENTS.includes(documentType)) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          400,
          null,
          `Invalid document type. Allowed: ${ALLOWED_DOCUMENTS.join(", ")}`,
        ),
      );
  }

  if (
    documentType === "otherDocuments" &&
    (!documentName || !String(documentName).trim())
  ) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          400,
          null,
          "documentName is required for otherDocuments",
        ),
      );
  }

  if (!req.file) {
    return res.status(400).json(new ApiResponse(400, null, "No file uploaded"));
  }

  const profile = await TeacherProfile.findOne({ user: req.user._id });

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Teacher profile not found"));
  }

  if (profile.profileStatus === "VERIFIED") {
    return res
      .status(403)
      .json(
        new ApiResponse(
          403,
          null,
          "Your profile has been verified. Contact the school office to upload new documents.",
        ),
      );
  }

  const result = await uploadToCloudinary(req.file, {
    folder: `school-website/teacher-documents/${documentType}`,
    resourceType: "auto",
  });

  const saved = applyDocumentUpload(profile, {
    documentType,
    documentName,
    file: {
      secure_url: result.secure_url,
      originalName: req.file.originalname,
    },
    uploadedBy: req.user._id,
  });

  await profile.save();

  return res.status(201).json(
    new ApiResponse(
      201,
      {
        documentType,
        url: saved.url,
        uploadedAt: saved.uploadedAt,
        documents: profile.documents,
      },
      `${SINGLE_DOCUMENT_LABELS[documentType] || "Document"} uploaded successfully`,
    ),
  );
});

exports.deleteMyTeacherDocument = asyncHandler(async (req, res) => {
  // FIX: was hard-coded to only ever look inside `otherDocuments` (since
  // that used to be the only bucket self-uploads ever landed in). Now
  // that self-uploads can go into any slot, this needs the same
  // documentType-aware deletion the admin endpoint uses — with the
  // added rule that a teacher may only delete documents *they*
  // uploaded, never ones an admin uploaded on their behalf.
  const { documentType, documentId } = req.params;

  if (!ALLOWED_DOCUMENTS.includes(documentType)) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          400,
          null,
          `Invalid document type. Allowed: ${ALLOWED_DOCUMENTS.join(", ")}`,
        ),
      );
  }

  const isArrayType = ARRAY_DOCUMENT_TYPES.includes(documentType);

  if (isArrayType && !mongoose.Types.ObjectId.isValid(documentId || "")) {
    return res
      .status(400)
      .json(
        new ApiResponse(
          400,
          null,
          "A valid documentId is required for this document type",
        ),
      );
  }

  const profile = await TeacherProfile.findOne({ user: req.user._id });

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Teacher profile not found"));
  }

  let doc;

  if (isArrayType) {
    doc = profile.documents[documentType]?.id?.(documentId);
  } else {
    doc = profile.documents[documentType];
  }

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

  if (isArrayType) {
    doc.deleteOne();
  } else {
    profile.documents[documentType] = null;
  }

  await profile.save();

  return res.json(
    new ApiResponse(
      200,
      { documents: profile.documents },
      "Document removed successfully",
    ),
  );
});

// ======================================================
// UPLOAD MY PROFILE PHOTO
// ======================================================

exports.uploadMyTeacherProfilePhoto = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "No profile photo uploaded"));
  }

  const profile = await TeacherProfile.findOne({ user: req.user._id });

  if (!profile) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Teacher profile not found"));
  }

  const result = await uploadToCloudinary(req.file, {
    folder: "school-website/profile-photos/teachers",
    resourceType: "image",
  });

  profile.profilePhoto = result.secure_url;

  await profile.save();

  return res.json(
    new ApiResponse(
      200,
      { profilePhoto: profile.profilePhoto },
      "Profile photo uploaded successfully",
    ),
  );
});
