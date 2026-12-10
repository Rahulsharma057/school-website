const XLSX = require("xlsx");
const mongoose = require("mongoose");

const User = require("../models/User");
const TeacherProfile = require("../models/TeacherProfile");
const School = require("../models/School");

const { hashPassword } = require("../services/authService");
const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");

// ======================================================
// HELPERS — same conventions as studentImportController.js
// ======================================================

const clean = (value) => {
  if (value === undefined || value === null) return "";
  return String(value).trim();
};

const hasValue = (row, keys) => keys.some((key) => clean(row[key]) !== "");

const pick = (row, keys) => {
  for (const key of keys) {
    const value = clean(row[key]);
    if (value !== "") return value;
  }
  return "";
};

const normalizeEmail = (email) => clean(email).toLowerCase();

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const parseExcelDate = (value) => {
  if (!value) return null;

  if (value instanceof Date) return value;

  if (typeof value === "number") {
    const date = XLSX.SSF.parse_date_code(value);
    if (date) {
      return new Date(date.y, date.m - 1, date.d, date.H || 0, date.M || 0, date.S || 0);
    }
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const splitList = (value) =>
  clean(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const EMPLOYMENT_TYPES = ["FULL_TIME", "PART_TIME", "CONTRACT", "GUEST"];
const GENDERS = ["MALE", "FEMALE", "OTHER"];
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const CATEGORIES = ["GENERAL", "OBC", "SC", "ST", "EWS"];
const MARITAL_STATUSES = ["SINGLE", "MARRIED", "DIVORCED", "WIDOWED"];

// ======================================================
// RESOLVE SCHOOL — optional on TeacherProfile, so a blank cell (or no
// defaultSchoolId chosen in the UI) is fine, same as createTeacher().
// ======================================================

const resolveSchool = async ({ schoolName, defaultSchoolId }, session) => {
  if (schoolName) {
    const doc = await School.findOne({
      name: { $regex: `^${escapeRegex(schoolName)}$`, $options: "i" },
    }).session(session);

    if (!doc) {
      throw new Error(`School "${schoolName}" not found`);
    }

    return doc._id;
  }

  if (defaultSchoolId) {
    const doc = await School.findById(defaultSchoolId).session(session);
    if (!doc) {
      throw new Error("Selected school not found");
    }
    return doc._id;
  }

  return null;
};

// ======================================================
// OPTIONAL PROFILE FIELDS — only ever set when the sheet actually
// gives that column a value, same "jo diya hai wahi add ho" rule the
// student importer follows.
// ======================================================

const buildOptionalProfileFields = (row) => {
  const fields = {};

  const simple = {
    qualification: ["Qualification", "qualification"],
    specialization: ["Specialization", "specialization"],
    otherQualification: ["Other Qualification", "other qualification"],
    employeeId: ["Employee ID", "employee id"],
    phone: ["Phone", "phone"],
    alternatePhone: ["Alternate Phone", "alternate phone"],
    personalEmail: ["Personal Email", "personal email"],
    aadharNumber: ["Aadhar Number", "aadhar number"],
    panNumber: ["PAN Number", "pan number"],
    nationality: ["Nationality", "nationality"],
    religion: ["Religion", "religion"],
    bankAccount: ["Bank Account", "bank account"],
    ifsc: ["IFSC", "ifsc"],
    bankName: ["Bank Name", "bank name"],
    accountHolderName: ["Account Holder Name", "account holder name"],
  };

  for (const [field, keys] of Object.entries(simple)) {
    if (hasValue(row, keys)) fields[field] = pick(row, keys);
  }

  if (hasValue(row, ["Experience Years", "experience years"])) {
    const years = Number(pick(row, ["Experience Years", "experience years"]));
    if (Number.isFinite(years)) fields.experienceYears = years;
  }

  if (hasValue(row, ["Employment Type", "employment type"])) {
    const raw = pick(row, ["Employment Type", "employment type"]).toUpperCase().replace(/\s+/g, "_");
    if (EMPLOYMENT_TYPES.includes(raw)) fields.employmentType = raw;
  }

  if (hasValue(row, ["Gender", "gender"])) {
    const raw = pick(row, ["Gender", "gender"]).toUpperCase();
    if (GENDERS.includes(raw)) fields.gender = raw;
  }

  if (hasValue(row, ["Blood Group", "blood group"])) {
    const raw = pick(row, ["Blood Group", "blood group"]).toUpperCase();
    if (BLOOD_GROUPS.includes(raw)) fields.bloodGroup = raw;
  }

  if (hasValue(row, ["Category", "category"])) {
    const raw = pick(row, ["Category", "category"]).toUpperCase();
    if (CATEGORIES.includes(raw)) fields.category = raw;
  }

  if (hasValue(row, ["Marital Status", "marital status"])) {
    const raw = pick(row, ["Marital Status", "marital status"]).toUpperCase();
    if (MARITAL_STATUSES.includes(raw)) fields.maritalStatus = raw;
  }

  if (hasValue(row, ["Date of Birth", "date of birth", "DOB", "dob"])) {
    const dob = parseExcelDate(row["Date of Birth"] ?? row["date of birth"] ?? row["DOB"] ?? row["dob"]);
    if (dob) fields.dateOfBirth = dob;
  }

  if (hasValue(row, ["Joining Date", "joining date"])) {
    const joiningDate = parseExcelDate(row["Joining Date"] ?? row["joining date"]);
    if (joiningDate) fields.joiningDate = joiningDate;
  }

  if (hasValue(row, ["Subjects", "subjects"])) {
    fields.subjects = splitList(pick(row, ["Subjects", "subjects"]));
  }

  if (hasValue(row, ["Previous Institutions", "previous institutions"])) {
    fields.previousInstitutions = splitList(pick(row, ["Previous Institutions", "previous institutions"]));
  }

  const addressKeys = {
    street: ["Address Street", "address street"],
    city: ["Address City", "address city"],
    state: ["Address State", "address state"],
    pincode: ["Address Pincode", "address pincode"],
  };
  const address = {};
  for (const [field, keys] of Object.entries(addressKeys)) {
    if (hasValue(row, keys)) address[field] = pick(row, keys);
  }
  if (Object.keys(address).length) fields.address = address;

  const emergencyKeys = {
    name: ["Emergency Contact Name", "emergency contact name"],
    phone: ["Emergency Contact Phone", "emergency contact phone"],
    relation: ["Emergency Contact Relation", "emergency contact relation"],
  };
  const emergencyContact = {};
  for (const [field, keys] of Object.entries(emergencyKeys)) {
    if (hasValue(row, keys)) emergencyContact[field] = pick(row, keys);
  }
  if (Object.keys(emergencyContact).length) fields.emergencyContact = emergencyContact;

  return fields;
};

// ======================================================
// IMPORT TEACHERS FROM EXCEL
//
// Mirrors studentImportController.importStudents: every row runs in
// its own transaction and only ever CREATES (User + TeacherProfile) —
// no update/overwrite path, so an existing teacher is never touched
// by an import; a row whose email already exists just fails.
// ======================================================

exports.importTeachers = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json(new ApiResponse(400, null, "Please upload an Excel file"));
  }

  const allowedExtensions = [".xlsx", ".xls"];
  const fileName = req.file.originalname.toLowerCase();

  if (!allowedExtensions.some((ext) => fileName.endsWith(ext))) {
    return res.status(400).json(new ApiResponse(400, null, "Only .xlsx and .xls files are allowed"));
  }

  const { schoolId: defaultSchoolId } = req.body || {};

  if (defaultSchoolId && !mongoose.Types.ObjectId.isValid(defaultSchoolId)) {
    return res.status(400).json(new ApiResponse(400, null, "Invalid schoolId"));
  }

  const workbook = XLSX.read(req.file.buffer, { type: "buffer", cellDates: true });

  if (!workbook.SheetNames.length) {
    return res.status(400).json(new ApiResponse(400, null, "Excel file contains no sheets"));
  }

  const allRows = [];

  for (const sheetName of workbook.SheetNames) {
    const worksheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(worksheet, { defval: "", raw: true });

    rows.forEach((row, index) => {
      allRows.push({ ...row, __sheetName: sheetName, __excelRow: index + 2 });
    });
  }

  if (!allRows.length) {
    return res.status(400).json(new ApiResponse(400, null, "Excel file contains no teacher data"));
  }

  const success = [];
  const failed = [];

  for (const row of allRows) {
    const session = await mongoose.startSession();

    try {
      session.startTransaction();

      const name = pick(row, ["Teacher Name", "teacher name", "Name", "name"]);
      const schoolName = pick(row, ["School", "school", "School Name", "school name"]);
      const email = normalizeEmail(pick(row, ["Email", "email"]));
      const password = pick(row, ["Password", "password"]);

      if (!name) throw new Error("Teacher Name is required");
      if (!email) throw new Error("Email is required");
      if (!password) throw new Error("Password is required");

      const schoolId = await resolveSchool({ schoolName, defaultSchoolId }, session);

      const existingUser = await User.findOne({ email }).session(session);
      if (existingUser) {
        throw new Error(`Email already registered: ${email}`);
      }

      const hashedPassword = await hashPassword(password);

      const createdUsers = await User.create(
        [
          {
            name,
            email,
            password: hashedPassword,
            role: "TEACHER",
            createdBy: req.user?._id,
            isActive: true,
          },
        ],
        { session },
      );

      const createdUser = createdUsers[0];

      const optionalFields = buildOptionalProfileFields(row);

      const createdProfiles = await TeacherProfile.create(
        [
          {
            user: createdUser._id,
            school: schoolId,
            status: "ACTIVE",
            profileStatus: "PENDING",
            ...optionalFields,
          },
        ],
        { session },
      );

      await session.commitTransaction();

      success.push({
        row: row.__excelRow,
        sheet: row.__sheetName,
        teacherId: createdProfiles[0]._id,
        userId: createdUser._id,
        name,
        email,
        school: schoolName || "",
      });
    } catch (error) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }

      failed.push({
        row: row.__excelRow,
        sheet: row.__sheetName,
        name: pick(row, ["Teacher Name", "teacher name", "Name", "name"]),
        email: pick(row, ["Email", "email"]),
        error: error.message,
      });
    } finally {
      await session.endSession();
    }
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        totalRows: allRows.length,
        successCount: success.length,
        failedCount: failed.length,
        success,
        failed,
      },
      `Import completed. ${success.length} teachers created and ${failed.length} failed.`,
    ),
  );
});
