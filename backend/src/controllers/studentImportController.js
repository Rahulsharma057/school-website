const XLSX = require("xlsx");
const mongoose = require("mongoose");

const User = require("../models/User");
const StudentProfile = require("../models/StudentProfile");
const StudentEnrollment = require("../models/StudentEnrollment");
const AcademicSession = require("../models/AcademicSession");
const Class = require("../models/Class");
const Section = require("../models/Section");

const generateRollNumber = require("../utils/generateRollNumber");
const generateAdmissionNumber = require("../utils/generateAdmissionNumber");
const generateEnrollmentNumber = require("../utils/generateEnrollmentNumber");
const { syncProfileFromEnrollment } = require("../services/enrollmentSyncService");
const { hashPassword } = require("../services/authService");
const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");

// ======================================================
// HELPERS
// ======================================================

const clean = (value) => {
  if (value === undefined || value === null) return "";
  return String(value).trim();
};

// FIX: a cell left truly empty by the user vs. a cell that exists but
// is blank both need to be treated as "not given" so optional fields
// are only ever set when the sheet actually provides them.
const hasValue = (row, keys) => {
  return keys.some((key) => clean(row[key]) !== "");
};

const pick = (row, keys) => {
  for (const key of keys) {
    const value = clean(row[key]);
    if (value !== "") return value;
  }
  return "";
};

const normalizeEmail = (email) => clean(email).toLowerCase();

const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const parseExcelDate = (value) => {
  if (!value) return null;

  if (value instanceof Date) {
    return value;
  }

  if (typeof value === "number") {
    const date = XLSX.SSF.parse_date_code(value);

    if (date) {
      return new Date(
        date.y,
        date.m - 1,
        date.d,
        date.H || 0,
        date.M || 0,
        date.S || 0,
      );
    }
  }

  const parsed = new Date(value);

  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

// ======================================================
// RESOLVE CLASS + SECTION
//
// FIX: Class has NO `section` field on its schema (sections are
// separate Section documents referenced from Class.sections[] /
// StudentProfile.section) — the old code did
// `Class.findOne({ className, section })`, which could never match
// any real document, so every single row failed with a false
// "Class not found" error and nothing ever got imported.
//
// `defaultClassId`/`defaultSectionId` come from the admin picking a
// class/section in the UI before uploading (see importStudents below)
// — used as the fallback only when a row's own Excel cell is blank,
// so a file can still mix multiple classes/sections in one upload.
// ======================================================

const resolveClassAndSection = async (
  { className, sectionName, defaultClassId, defaultSectionId },
  session,
) => {
  let classDoc = null;

  if (className) {
    classDoc = await Class.findOne({
      className: { $regex: `^${escapeRegex(className)}$`, $options: "i" },
    }).session(session);

    if (!classDoc) {
      throw new Error(`Class "${className}" not found`);
    }
  } else if (defaultClassId) {
    classDoc = await Class.findById(defaultClassId).session(session);

    if (!classDoc) {
      throw new Error("Selected class not found");
    }
  } else {
    throw new Error(
      "Class Name is required (or choose a class before importing)",
    );
  }

  let sectionDoc = null;

  if (classDoc.hasSections) {
    if (sectionName) {
      sectionDoc = await Section.findOne({
        class: classDoc._id,
        name: sectionName.toUpperCase(),
      }).session(session);

      if (!sectionDoc) {
        throw new Error(
          `Section "${sectionName}" not found in class "${classDoc.className}"`,
        );
      }
    } else if (defaultSectionId) {
      sectionDoc = await Section.findById(defaultSectionId).session(session);

      if (!sectionDoc || String(sectionDoc.class) !== String(classDoc._id)) {
        throw new Error("Selected section does not belong to this class");
      }
    } else {
      throw new Error(
        `Class "${classDoc.className}" has sections — Section is required`,
      );
    }
  }
  // classDoc.hasSections === false: section (if the sheet gave one
  // anyway) is simply ignored, same as the Create Student form.

  return { classDoc, sectionDoc };
};

// ======================================================
// RESOLVE ACADEMIC SESSION
//
// Roll numbers / enrollment numbers are generated per academic
// session (StudentEnrollment-scoped) — same requirement
// createStudent() already has. A row can name one explicitly
// ("Academic Session" column, matched by code/name/displayName);
// otherwise it falls back to whatever session was chosen in the UI,
// and finally to the school's currently-active session.
// ======================================================

const resolveAcademicSession = async (
  { sessionLabel, defaultAcademicSessionId },
  session,
) => {
  if (sessionLabel) {
    const regex = { $regex: `^${escapeRegex(sessionLabel)}$`, $options: "i" };
    const doc = await AcademicSession.findOne({
      $or: [{ code: regex }, { name: regex }, { displayName: regex }],
    }).session(session);

    if (!doc) {
      throw new Error(`Academic session "${sessionLabel}" not found`);
    }

    return doc;
  }

  if (defaultAcademicSessionId) {
    const doc = await AcademicSession.findById(defaultAcademicSessionId).session(
      session,
    );

    if (!doc) {
      throw new Error("Selected academic session not found");
    }

    return doc;
  }

  const active = await AcademicSession.findOne({ isActive: true }).session(
    session,
  );

  if (!active) {
    throw new Error(
      "No active academic session found — specify one in the Excel sheet or choose one before importing",
    );
  }

  return active;
};

// ======================================================
// OPTIONAL PROFILE FIELDS
//
// FIX: naya — sirf wahi fields set hote hain jo sheet mein actually
// diye gaye hain ("jo field excel me diye hain wahi add ho") — kisi
// bhi optional field ke liye forced default nahi, aur is wajah se
// baaki (phone/address/dob/etc.) StudentProfile schema ke apne
// defaults ("" / null) par rehte hain jab tak admin khud na bhare.
// ======================================================

const buildOptionalProfileFields = (row) => {
  const fields = {};

  const simple = {
    fatherName: ["Father Name", "father name"],
    motherName: ["Mother Name", "mother name"],
    guardianOccupation: ["Guardian Occupation", "guardian occupation"],
    phone: [
      "Phone",
      "phone",
      "Mobile Number",
      "mobile number",
      "Mobile",
      "mobile",
    ],
    bloodGroup: ["Blood Group", "blood group"],
    previousSchool: ["Previous School", "previous school"],
    house: ["House", "house"],
    category: ["Category", "category"],
    religion: ["Religion", "religion"],
    nationality: ["Nationality", "nationality"],
    transportMode: ["Transport Mode", "transport mode"],
    busRoute: ["Bus Route", "bus route"],
    medicalConditions: ["Medical Conditions", "medical conditions"],
    aadharNumber: ["Aadhar Number", "aadhar number"],
    // FIX: "S.R. No." (the school's own register number, e.g. 1453) is a
    // common column in parent-maintained admission registers — it maps
    // straight onto Admission Number. "Sr. No." (a plain 1/2/3 row count)
    // is intentionally NOT aliased here since it carries no real data.
    admissionNumber: [
      "Admission Number",
      "admission number",
      "S.R. No.",
      "S.R. No",
      "S.R.No.",
      "S.R.No",
      "SR No.",
      "SR No",
      "SR.No.",
      "sr. no.",
      "sr no",
    ],
  };

  for (const [field, keys] of Object.entries(simple)) {
    if (hasValue(row, keys)) {
      fields[field] = pick(row, keys);
    }
  }

  if (hasValue(row, ["Date of Birth", "date of birth", "DOB", "dob"])) {
    const dob = parseExcelDate(
      row["Date of Birth"] ?? row["date of birth"] ?? row["DOB"] ?? row["dob"],
    );
    if (dob) fields.dateOfBirth = dob;
  }

  if (hasValue(row, ["Admission Date", "admission date"])) {
    const admissionDate = parseExcelDate(
      row["Admission Date"] ?? row["admission date"],
    );
    if (admissionDate) fields.admissionDate = admissionDate;
  }

  const addressKeys = {
    street: ["Address Street", "address street"],
    // FIX: "Village" is how most rural admission registers record the
    // locality — reuses the existing "City" field rather than needing a
    // new schema field, since both are just "which place" to the form.
    city: ["Address City", "address city", "Village", "village"],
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
  if (Object.keys(emergencyContact).length) {
    fields.emergencyContact = emergencyContact;
  }

  return fields;
};

// ======================================================
// IMPORT STUDENTS FROM EXCEL
// ======================================================

exports.importStudents = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json(
      new ApiResponse(400, null, "Please upload an Excel file"),
    );
  }

  const allowedExtensions = [".xlsx", ".xls"];
  const fileName = req.file.originalname.toLowerCase();

  if (!allowedExtensions.some((ext) => fileName.endsWith(ext))) {
    return res.status(400).json(
      new ApiResponse(400, null, "Only .xlsx and .xls files are allowed"),
    );
  }

  // FIX: naya — admin ek class (aur zaroorat pade to section/academic
  // session) pehle se UI mein choose kar sakta hai. Diya gaya to har
  // row ke liye fallback ban jaata hai jab us row ka apna Excel cell
  // blank ho — isse single-class sheet mein "Class Name"/"Section"
  // column bharne ki zaroorat nahi padti, lekin multi-class sheet bhi
  // (apne column values ke saath) waise hi chalti rehti hai.
  const { classId: defaultClassId, sectionId: defaultSectionId, academicSessionId: defaultAcademicSessionId } =
    req.body || {};

  if (defaultClassId && !mongoose.Types.ObjectId.isValid(defaultClassId)) {
    return res.status(400).json(new ApiResponse(400, null, "Invalid classId"));
  }
  if (defaultSectionId && !mongoose.Types.ObjectId.isValid(defaultSectionId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid sectionId"));
  }
  if (
    defaultAcademicSessionId &&
    !mongoose.Types.ObjectId.isValid(defaultAcademicSessionId)
  ) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid academicSessionId"));
  }

  // ====================================================
  // READ EXCEL
  // ====================================================

  const workbook = XLSX.read(req.file.buffer, {
    type: "buffer",
    cellDates: true,
  });

  if (!workbook.SheetNames.length) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Excel file contains no sheets"));
  }

  const allRows = [];

  for (const sheetName of workbook.SheetNames) {
    const worksheet = workbook.Sheets[sheetName];

    const rows = XLSX.utils.sheet_to_json(worksheet, {
      defval: "",
      raw: true,
    });

    rows.forEach((row, index) => {
      allRows.push({
        ...row,
        __sheetName: sheetName,
        __excelRow: index + 2,
      });
    });
  }

  if (!allRows.length) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Excel file contains no student data"));
  }

  // ====================================================
  // RESULT
  // ====================================================

  const success = [];
  const failed = [];

  // ====================================================
  // PROCESS EACH STUDENT
  //
  // NOTE: every row runs in its own transaction and only ever
  // *creates* new documents (User / StudentProfile /
  // StudentEnrollment). There is no update/overwrite path here at
  // all, so existing students are never touched by an import — a row
  // whose email already exists simply fails (pushed to `failed`)
  // instead of modifying that existing account.
  // ====================================================

  for (const row of allRows) {
    const session = await mongoose.startSession();

    try {
      session.startTransaction();

      // ------------------------------------------------
      // EXCEL FIELDS
      // ------------------------------------------------

      const name = pick(row, ["Student Name", "student name", "Name"]);
      const className = pick(row, ["Class Name", "class name", "Class"]);
      const sectionName = pick(row, ["Section", "section"]);
      const sessionLabel = pick(row, [
        "Academic Session",
        "academic session",
        "Academic Year",
        "academic year",
      ]);
      const email = normalizeEmail(pick(row, ["Email", "email"]));
      const mobileNumber = pick(row, [
        "Phone",
        "phone",
        "Mobile Number",
        "mobile number",
        "Mobile",
        "mobile",
      ]);

      // FIX: registers like the one admins actually keep (name/father/
      // mother/village/mobile/email) don't have a Password column at
      // all — requiring one made every row in that format fail. When
      // it's missing, fall back to the student's own mobile number (so
      // it's unique and easy for them to remember), then a fixed
      // default as a last resort.
      const password =
        pick(row, ["Password", "password"]) ||
        mobileNumber ||
        "Student@123";

      // ------------------------------------------------
      // VALIDATION
      // ------------------------------------------------

      if (!name) throw new Error("Student Name is required");
      if (!email) throw new Error("Email is required");

      // ------------------------------------------------
      // CLASS + SECTION + ACADEMIC SESSION
      // ------------------------------------------------

      const { classDoc, sectionDoc } = await resolveClassAndSection(
        { className, sectionName, defaultClassId, defaultSectionId },
        session,
      );

      const academicSession = await resolveAcademicSession(
        { sessionLabel, defaultAcademicSessionId },
        session,
      );

      // ------------------------------------------------
      // CHECK EMAIL (never overwrites an existing account)
      // ------------------------------------------------

      const existingUser = await User.findOne({ email }).session(session);

      if (existingUser) {
        throw new Error(`Email already registered: ${email}`);
      }

      // ------------------------------------------------
      // CREATE USER
      // ------------------------------------------------

      const hashedPassword = await hashPassword(password);

      const createdUsers = await User.create(
        [
          {
            name,
            email,
            password: hashedPassword,
            role: "STUDENT",
            createdBy: req.user?._id,
          },
        ],
        { session },
      );

      const createdUser = createdUsers[0];

      // ------------------------------------------------
      // ROLL NUMBER / ADMISSION NUMBER / ENROLLMENT NUMBER
      // — same centralized, session-scoped generators
      // createStudent() uses, so an imported student's numbers never
      // collide with ones created through the normal Add Student form.
      // ------------------------------------------------

      const rollNumber = await generateRollNumber(
        {
          academicSession: academicSession._id,
          class: classDoc._id,
          section: sectionDoc?._id || null,
        },
        session,
      );

      const optionalFields = buildOptionalProfileFields(row);

      const finalAdmissionNumber = optionalFields.admissionNumber
        ? optionalFields.admissionNumber
        : await generateAdmissionNumber(session);
      delete optionalFields.admissionNumber;

      const enrollmentNumber = await generateEnrollmentNumber(
        academicSession._id,
        session,
      );

      // ------------------------------------------------
      // CREATE STUDENT PROFILE
      // ------------------------------------------------

      const createdProfiles = await StudentProfile.create(
        [
          {
            user: createdUser._id,
            institutionType: "SCHOOL",
            class: classDoc._id,
            section: sectionDoc?._id || null,
            rollNumber,
            admissionNumber: finalAdmissionNumber,
            status: "ACTIVE",
            ...optionalFields,
          },
        ],
        { session },
      );

      const profile = createdProfiles[0];

      // ------------------------------------------------
      // CREATE ENROLLMENT (keeps profile + enrollment in sync from
      // day one, same as createStudent())
      // ------------------------------------------------

      const [enrollment] = await StudentEnrollment.create(
        [
          {
            student: createdUser._id,
            academicSession: academicSession._id,
            class: classDoc._id,
            section: sectionDoc?._id || null,
            rollNumber,
            enrollmentNumber,
            admissionNumber: finalAdmissionNumber,
            admissionDate: optionalFields.admissionDate || null,
            institutionType: "SCHOOL",
            enrollmentType: "FRESH_ADMISSION",
            createdBy: req.user?._id,
          },
        ],
        { session },
      );

      await syncProfileFromEnrollment(enrollment, { session });

      // ------------------------------------------------
      // COMMIT
      // ------------------------------------------------

      await session.commitTransaction();

      success.push({
        row: row.__excelRow,
        sheet: row.__sheetName,
        studentId: profile._id,
        userId: createdUser._id,
        name,
        email,
        className: classDoc.className,
        section: sectionDoc?.name || "",
        academicSession: academicSession.code || academicSession.name || "",
        rollNumber,
        // Surfaced so the admin can see/share login credentials when the
        // sheet didn't include its own Password column.
        password,
      });
    } catch (error) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }

      failed.push({
        row: row.__excelRow,
        sheet: row.__sheetName,
        name: pick(row, ["Student Name", "student name", "Name"]),
        email: pick(row, ["Email", "email"]),
        className: pick(row, ["Class Name", "class name", "Class"]),
        error: error.message,
      });
    } finally {
      await session.endSession();
    }
  }

  // ====================================================
  // RESPONSE
  // ====================================================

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
      `Import completed. ${success.length} students created and ${failed.length} failed.`,
    ),
  );
});
