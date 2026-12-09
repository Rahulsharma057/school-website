const mongoose = require("mongoose");

const Exam = require("../models/Exam");
const Class = require("../models/Class");
const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");
const { resolveAcademicSessionId } = require("../utils/resolveAcademicSession");

// =====================================================
// CONSTANTS
// =====================================================

const EXAM_CATEGORIES = [
  "PERIODIC_TEST", "UNIT_TEST", "INTERNAL", "MID_TERM", "MID_SEMESTER",
  "HALF_YEARLY", "PRE_ANNUAL", "ANNUAL", "END_SEMESTER", "PRACTICAL",
  "PROJECT", "ASSIGNMENT", "OTHER",
];

const SUBJECT_TYPES = ["COMPULSORY", "OPTIONAL", "ELECTIVE", "ADDITIONAL"];
const SYLLABUS_TYPES = ["FULL_SYLLABUS", "PARTIAL_SYLLABUS", "CUSTOM"];
const CALCULATION_METHODS = ["DIRECT_TOTAL", "WEIGHTED"];
const PASSING_TYPES = ["NONE", "PERCENTAGE", "MARKS"];
const EXAM_STATUSES = ["DRAFT", "OPEN", "PUBLISHED", "LOCKED"];

// FIX: PUBLISHED exam mein sirf ye fields change karne ki ijazat hai.
// Baaki sab (subjects, weightage, calculationMethod, isFinal, etc.)
// published hone ke baad structurally frozen rehte hain, warna
// pehle se generated result/marksheets data se mismatch ho jayega.
// (Ab isko actually enforce bhi kiya ja raha hai updateExam mein —
// pehle ye block commented tha isliye locking sirf naam ki thi.)
const EDITABLE_FIELDS_WHEN_PUBLISHED = new Set([
  "status", "startDate", "endDate", "examName", "examCode",
  "periodName", "syllabusDescription",
]);

// =====================================================
// HELPERS
// =====================================================

const getAcademicYear = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  return month >= 3 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
};

const toNumber = (value, defaultValue = 0) => {
  if (value === undefined || value === null || value === "") return defaultValue;
  const number = Number(value);
  return Number.isFinite(number) ? number : NaN;
};

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const normalizeComponent = (component = {}) => ({
  name: String(component.name || "").trim(),
  maxMarks: toNumber(component.maxMarks, 0),
  passingMarks: toNumber(component.passingMarks, 0),
  weightage: toNumber(component.weightage, 0),
});

// FIX: subject ab do modes support karta hai —
//  1) component-based (jaise Science: Theory + Practical)
//  2) direct marks (jaise Maths: seedha 100 marks, koi component nahi)
// Pehle components na hone par maxMarks hamesha 0 ban jaata tha
// (reduce on empty array), isliye direct-marks subject create hi
// nahi ho pata tha. Ab hasComponents check karke sahi source se
// maxMarks liya jaata hai.
const normalizeSubject = (subject = {}) => {
  const hasComponents = Array.isArray(subject.components) && subject.components.length > 0;

  const components = hasComponents ? subject.components.map(normalizeComponent) : [];

  let maxMarks;
  if (hasComponents) {
    maxMarks = components.reduce((total, c) => total + Number(c.maxMarks || 0), 0);
  } else {
    maxMarks = toNumber(subject.maxMarks, 0);
    if (!Number.isFinite(maxMarks) || maxMarks < 0) maxMarks = 0;
  }

  let passingMarks = toNumber(subject.passingMarks, 0);
  if (!Number.isFinite(passingMarks)) passingMarks = 0;
  if (passingMarks > maxMarks) passingMarks = maxMarks;

  let weightage = toNumber(subject.weightage, 100);
  if (!Number.isFinite(weightage)) weightage = 100;

  return {
    subject: subject.subject,
    subjectName: String(subject.subjectName || "").trim(),
    subjectCode: String(subject.subjectCode || "").trim().toUpperCase(),
    subjectType: subject.subjectType || "COMPULSORY",
    optionalGroup: subject.optionalGroup ? String(subject.optionalGroup).trim() : null,
    components,
    maxMarks,
    passingMarks,
    weightage,
    isOptional: Boolean(subject.isOptional),
  };
};

const validateComponents = (components, subjectName) => {
  if (!Array.isArray(components) || components.length === 0) {
    return `At least one component is required for "${subjectName}"`;
  }

  const names = new Set();

  for (const component of components) {
    const name = String(component?.name || "").trim();
    if (!name) return `Component name is required for "${subjectName}"`;

    const maxMarks = toNumber(component.maxMarks);
    if (!Number.isFinite(maxMarks) || maxMarks <= 0) {
      return `Invalid max marks for component "${name}" in "${subjectName}"`;
    }

    const passingMarks = toNumber(component.passingMarks, 0);
    if (!Number.isFinite(passingMarks) || passingMarks < 0) {
      return `Invalid passing marks for component "${name}"`;
    }
    if (passingMarks > maxMarks) {
      return `Passing marks cannot exceed max marks for component "${name}"`;
    }

    const weightage = toNumber(component.weightage, 0);
    if (!Number.isFinite(weightage) || weightage < 0 || weightage > 100) {
      return `Invalid weightage for component "${name}"`;
    }

    const key = name.toLowerCase();
    if (names.has(key)) return `Duplicate component "${name}" in "${subjectName}"`;
    names.add(key);
  }

  return "";
};

// FIX: naya — agar components weightage use kar rahe hain (koi ek bhi
// component ka weightage > 0 hai), to sabka total exactly 100 hona
// chahiye. Pehle 80 + 40 = 120 jaisa combination bhi silently accept
// ho jaata tha.
const validateComponentWeightageSum = (components, subjectName) => {
  const totalWeightage = components.reduce((total, c) => total + toNumber(c?.weightage, 0), 0);
  const anyWeightageUsed = components.some((c) => toNumber(c?.weightage, 0) > 0);

  if (anyWeightageUsed && Math.abs(totalWeightage - 100) > 0.01) {
    return `Component weightage must total 100 for "${subjectName}" (currently ${totalWeightage})`;
  }

  return "";
};

// FIX: naya — direct-marks subject (koi component nahi) ke liye
// validation, kyunki validateComponents sirf component-mode subjects
// pe chalta hai.
const validateDirectMarks = (subject, subjectName) => {
  const maxMarks = toNumber(subject.maxMarks);
  if (!Number.isFinite(maxMarks) || maxMarks <= 0) {
    return `Invalid max marks for "${subjectName}"`;
  }

  const passingMarks = toNumber(subject.passingMarks, 0);
  if (!Number.isFinite(passingMarks) || passingMarks < 0) {
    return `Invalid passing marks for "${subjectName}"`;
  }
  if (passingMarks > maxMarks) {
    return `Passing marks cannot exceed max marks for "${subjectName}"`;
  }

  return "";
};

const validateSubjects = (subjects) => {
  if (!Array.isArray(subjects) || subjects.length === 0) {
    return "At least one subject is required";
  }

  const subjectIds = new Set();
  const subjectNames = new Set();
  const subjectCodes = new Set();

  for (const subject of subjects) {
    if (!subject?.subject || !isValidObjectId(subject.subject)) {
      return "Valid subject is required";
    }

    const subjectName = String(subject.subjectName || "").trim();
    if (!subjectName) return "Subject name is required";

    const subjectId = String(subject.subject);
    const lowerName = subjectName.toLowerCase();

    if (subjectIds.has(subjectId)) return `Duplicate subject "${subjectName}"`;
    if (subjectNames.has(lowerName)) return `Duplicate subject "${subjectName}"`;

    subjectIds.add(subjectId);
    subjectNames.add(lowerName);

    const subjectCode = String(subject.subjectCode || "").trim().toUpperCase();
    if (subjectCode) {
      if (subjectCodes.has(subjectCode)) return `Duplicate subject code "${subjectCode}"`;
      subjectCodes.add(subjectCode);
    }

    const subjectType = subject.subjectType || "COMPULSORY";
    if (!SUBJECT_TYPES.includes(subjectType)) {
      return `Invalid subject type for "${subjectName}"`;
    }

    if (["OPTIONAL", "ELECTIVE"].includes(subjectType)) {
      if (!subject.optionalGroup || !String(subject.optionalGroup).trim()) {
        return `Optional group is required for "${subjectName}"`;
      }
    }

    // FIX: component-mode vs direct-marks mode dono support karte hain ab.
    const hasComponents = Array.isArray(subject.components) && subject.components.length > 0;

    let totalMarks;

    if (hasComponents) {
      const componentError = validateComponents(subject.components, subjectName);
      if (componentError) return componentError;

      const weightageError = validateComponentWeightageSum(subject.components, subjectName);
      if (weightageError) return weightageError;

      totalMarks = subject.components.reduce(
        (total, c) => total + toNumber(c?.maxMarks, 0), 0
      );
    } else {
      const directError = validateDirectMarks(subject, subjectName);
      if (directError) return directError;

      totalMarks = toNumber(subject.maxMarks, 0);
    }

    if (totalMarks <= 0) return `Total marks must be greater than 0 for "${subjectName}"`;

    const passingMarks = toNumber(subject.passingMarks, 0);
    if (!Number.isFinite(passingMarks) || passingMarks < 0) {
      return `Invalid passing marks for "${subjectName}"`;
    }
    if (passingMarks > totalMarks) {
      return `Passing marks cannot exceed total marks for "${subjectName}"`;
    }

    const weightage = toNumber(subject.weightage, 100);
    if (!Number.isFinite(weightage) || weightage < 0 || weightage > 100) {
      return `Invalid weightage for "${subjectName}"`;
    }
  }

  return "";
};

const validateResultCombinationFields = ({ weightage, resultContribution, isFinal }) => {
  if (weightage !== undefined && weightage !== null) {
    const w = Number(weightage);
    if (!Number.isFinite(w) || w < 0 || w > 100) {
      return "weightage must be a number between 0 and 100";
    }
  }

  if (resultContribution !== undefined && typeof resultContribution !== "boolean") {
    return "resultContribution must be true or false";
  }

  if (isFinal !== undefined && typeof isFinal !== "boolean") {
    return "isFinal must be true or false";
  }

  return "";
};

// FIX: same class/program + academicYear group ke andar dusre exams
// ke against isFinal aur weightage sum check karta hai, aur ab
// isFinal + resultContribution ke beech ka business rule bhi enforce
// karta hai — pehle ye dono independent flags the aur ek exam
// isFinal:true ho sakta tha jabki resultContribution:false ho, jo
// contradiction hai (final exam jo result mein count hi nahi hota).
const validateSiblingCombination = async ({
  institutionType, classId, programId, semester, academicYear,
  weightage, resultContribution, isFinal, excludeExamId,
}) => {
  const finalResultContribution = resultContribution !== undefined ? Boolean(resultContribution) : true;
  const finalWeightage = weightage !== undefined && weightage !== null ? Number(weightage) : 100;
  const finalIsFinal = Boolean(isFinal);

  // FIX: final exam hamesha result mein contribute karna chahiye.
  if (finalIsFinal && !finalResultContribution) {
    return "A final exam (isFinal) must contribute to the result — resultContribution cannot be false";
  }

  // agar ye exam khud result mein contribute hi nahi karta, to
  // sibling weightage/isFinal check ki zaroorat nahi.
  if (!finalResultContribution && !finalIsFinal) return "";

  const siblingQuery = { institutionType, academicYear };
  if (institutionType === "SCHOOL") {
    siblingQuery.class = classId;
  } else {
    siblingQuery.program = programId;
    siblingQuery.semester = semester;
  }
  if (excludeExamId) siblingQuery._id = { $ne: excludeExamId };

  const siblings = await Exam.find(siblingQuery)
    .select("weightage resultContribution isFinal examName");

  if (finalIsFinal) {
    const otherFinal = siblings.find((s) => s.isFinal);
    if (otherFinal) {
      return `"${otherFinal.examName}" is already marked as the final exam for this academic year`;
    }
  }

  if (finalResultContribution) {
    const siblingWeightageTotal = siblings
      .filter((s) => s.resultContribution)
      .reduce((total, s) => total + Number(s.weightage || 0), 0);

    const combinedTotal = siblingWeightageTotal + finalWeightage;
    if (combinedTotal > 100) {
      return `Combined weightage of exams contributing to the final result cannot exceed 100 (currently ${combinedTotal})`;
    }
  }

  return "";
};

// FIX: naya — examCode diya gaya ho to same class/program+semester+
// academicYear scope ke andar unique hona chahiye. Pehle koi check
// hi nahi tha, isliye same code do exams mein reuse ho sakta tha.
const validateExamCodeUniqueness = async ({
  examCode, institutionType, classId, programId, semester, academicYear, excludeExamId,
}) => {
  const trimmedCode = String(examCode || "").trim().toUpperCase();
  if (!trimmedCode) return ""; // examCode optional hai

  const query = { institutionType, academicYear, examCode: trimmedCode };
  if (institutionType === "SCHOOL") {
    query.class = classId;
  } else {
    query.program = programId;
    query.semester = semester;
  }
  if (excludeExamId) query._id = { $ne: excludeExamId };

  const existing = await Exam.findOne(query).select("examName");
  if (existing) {
    return `Exam code "${trimmedCode}" is already used by "${existing.examName}" for this class/year`;
  }

  return "";
};

// FIX: naya — same class/program+semester + academicYear + examCategory
// ke against duplicate exam check. periodName ko bhi match mein liya
// hai taaki "Unit Test 1" aur "Unit Test 2" jaise legitimate multiple
// exams same category ke andar allowed rahein, lekin same category +
// same (ya blank) period ka dobara exam create/duplicate na ho.
const validateDuplicateCategory = async ({
  institutionType, classId, programId, semester, academicYear,
  examCategory, periodName, excludeExamId,
}) => {
  const normalizedPeriod = periodName ? String(periodName).trim().toLowerCase() : "";

  const query = { institutionType, academicYear, examCategory: examCategory || "OTHER" };
  if (institutionType === "SCHOOL") {
    query.class = classId;
  } else {
    query.program = programId;
    query.semester = semester;
  }
  if (excludeExamId) query._id = { $ne: excludeExamId };

  const candidates = await Exam.find(query).select("examName periodName");

  const duplicate = candidates.find((c) => {
    const candidatePeriod = c.periodName ? String(c.periodName).trim().toLowerCase() : "";
    return candidatePeriod === normalizedPeriod;
  });

  if (duplicate) {
    const periodLabel = periodName ? ` with period "${periodName}"` : "";
    return `An exam of category "${examCategory}"${periodLabel} already exists for this class/year ("${duplicate.examName}")`;
  }

  return "";
};

const validateExam = (data) => {
  const {
    examName, academicYear, institutionType, examCategory, classId, programId,
    semester, totalSemesters, passingPercentage, startDate, endDate,
    syllabusType, calculationMethod, passingType, status,
  } = data;

  if (!examName || !String(examName).trim()) return "Exam name is required";
  if (!academicYear || !String(academicYear).trim()) return "Academic year is required";

  if (!["SCHOOL", "COLLEGE"].includes(institutionType)) {
    return "Institution type must be SCHOOL or COLLEGE";
  }

  if (institutionType === "SCHOOL") {
    if (!classId) return "Class is required for school exam";
    if (!isValidObjectId(classId)) return "Invalid class ID";

    if (
      programId ||
      (semester !== undefined && semester !== null) ||
      (totalSemesters !== undefined && totalSemesters !== null)
    ) {
      return "Program and semester are not allowed for school exam";
    }
  }

  if (institutionType === "COLLEGE") {
    if (!programId) return "Program is required for college exam";
    if (!isValidObjectId(programId)) return "Invalid program ID";

    if (!Number.isInteger(Number(semester)) || Number(semester) < 1) {
      return "Valid semester is required for college exam";
    }
    if (!Number.isInteger(Number(totalSemesters)) || Number(totalSemesters) < 1) {
      return "Total semesters are required for college exam";
    }
    if (Number(semester) > Number(totalSemesters)) {
      return "Semester cannot be greater than total semesters";
    }
    if (classId) return "Class is not allowed for college exam";
  }

  if (examCategory && !EXAM_CATEGORIES.includes(examCategory)) return "Invalid exam category";
  if (syllabusType && !SYLLABUS_TYPES.includes(syllabusType)) return "Invalid syllabus type";
  if (calculationMethod && !CALCULATION_METHODS.includes(calculationMethod)) {
    return "Invalid calculation method";
  }
  if (passingType && !PASSING_TYPES.includes(passingType)) return "Invalid passing type";

  if (
    passingPercentage !== undefined && passingPercentage !== null &&
    (!Number.isFinite(Number(passingPercentage)) || Number(passingPercentage) < 0 || Number(passingPercentage) > 100)
  ) {
    return "Passing percentage must be between 0 and 100";
  }

  if (status && !EXAM_STATUSES.includes(status)) return "Invalid exam status";

  if (startDate) {
    const start = new Date(startDate);
    if (Number.isNaN(start.getTime())) return "Invalid start date";
  }
  if (endDate) {
    const end = new Date(endDate);
    if (Number.isNaN(end.getTime())) return "Invalid end date";
  }
  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end < start) {
      return "End date cannot be before start date";
    }
  }

  return "";
};

// =====================================================
// CREATE EXAM
// =====================================================

exports.createExam = asyncHandler(async (req, res) => {
  const {
    examName, examCode, academicYear, institutionType,
    classId, programId, semester, totalSemesters,
    examCategory, periodName,
    syllabusType, syllabusDescription,
    subjects,
    calculationMethod, passingType, passingPercentage,
    status, startDate, endDate,
    weightage, resultContribution, isFinal,
  } = req.body;

  const resolvedAcademicYear = academicYear || getAcademicYear();
  const resolvedExamCategory = examCategory || "OTHER";

  const examError = validateExam({
    examName,
    academicYear: resolvedAcademicYear,
    institutionType, examCategory, classId, programId, semester, totalSemesters,
    passingPercentage, startDate, endDate, syllabusType, calculationMethod, passingType, status,
  });

  if (examError) return res.status(400).json(new ApiResponse(400, null, examError));

  const combinationError = validateResultCombinationFields({ weightage, resultContribution, isFinal });
  if (combinationError) return res.status(400).json(new ApiResponse(400, null, combinationError));

  const effectiveClassId = institutionType === "SCHOOL" ? classId : null;
  const effectiveProgramId = institutionType === "COLLEGE" ? programId : null;
  const effectiveSemester = institutionType === "COLLEGE" ? Number(semester) : null;

  // sibling exams (same class/program+semester+academicYear) ke
  // against isFinal aur weightage-sum check.
  const siblingError = await validateSiblingCombination({
    institutionType,
    classId: effectiveClassId,
    programId: effectiveProgramId,
    semester: effectiveSemester,
    academicYear: resolvedAcademicYear,
    weightage, resultContribution, isFinal,
  });
  if (siblingError) return res.status(400).json(new ApiResponse(400, null, siblingError));

  // FIX: examCode uniqueness aur category+period duplicate check.
  const examCodeError = await validateExamCodeUniqueness({
    examCode,
    institutionType,
    classId: effectiveClassId,
    programId: effectiveProgramId,
    semester: effectiveSemester,
    academicYear: resolvedAcademicYear,
  });
  if (examCodeError) return res.status(400).json(new ApiResponse(400, null, examCodeError));

  const duplicateCategoryError = await validateDuplicateCategory({
    institutionType,
    classId: effectiveClassId,
    programId: effectiveProgramId,
    semester: effectiveSemester,
    academicYear: resolvedAcademicYear,
    examCategory: resolvedExamCategory,
    periodName,
  });
  if (duplicateCategoryError) return res.status(400).json(new ApiResponse(400, null, duplicateCategoryError));

  const subjectError = validateSubjects(subjects);
  if (subjectError) return res.status(400).json(new ApiResponse(400, null, subjectError));

  const normalizedSubjects = subjects.map(normalizeSubject);

  // Best-effort link to the real AcademicSession — explicit
  // academicSessionId wins if the caller sends one, otherwise resolved
  // from the academicYear string (see resolveAcademicSession.js for why
  // this isn't a plain string match). Never blocks creation on a miss.
  const resolvedAcademicSessionObjectId = await resolveAcademicSessionId({
    academicSessionId: req.body.academicSessionId,
    academicYear: resolvedAcademicYear,
  });

  const exam = await Exam.create({
    examName: String(examName).trim(),
    examCode: examCode ? String(examCode).trim().toUpperCase() : "",
    academicYear: String(resolvedAcademicYear).trim(),
    academicSession: resolvedAcademicSessionObjectId,
    institutionType,
    class: effectiveClassId,
    program: effectiveProgramId,
    semester: effectiveSemester,
    totalSemesters: institutionType === "COLLEGE" ? Number(totalSemesters) : null,
    examCategory: resolvedExamCategory,
    periodName: periodName ? String(periodName).trim() : null,
    syllabusType: syllabusType || "FULL_SYLLABUS",
    syllabusDescription: syllabusDescription ? String(syllabusDescription).trim() : "",
    subjects: normalizedSubjects,
    calculationMethod: calculationMethod || "DIRECT_TOTAL",
    passingType: passingType || "NONE",
    passingPercentage: passingPercentage !== undefined ? Number(passingPercentage) : 0,
    weightage: weightage !== undefined ? Number(weightage) : 100,
    resultContribution: resultContribution !== undefined ? Boolean(resultContribution) : true,
    isFinal: isFinal !== undefined ? Boolean(isFinal) : false,
    status: status || "DRAFT",
    startDate: startDate || null,
    endDate: endDate || null,
    createdBy: req.user?._id || null,
  });

  return res.status(201).json(new ApiResponse(201, exam, "Exam created successfully"));
});

// =====================================================
// GET ALL EXAMS
// =====================================================

exports.getAllExams = asyncHandler(async (req, res) => {
  const { institutionType, academicYear, classId, programId, semester, examCategory, status, search } = req.query;

  const query = {};

  if (institutionType) query.institutionType = institutionType;
  if (typeof academicYear === "string") query.academicYear = academicYear;

  if (classId) {
    if (!isValidObjectId(classId)) return res.status(400).json(new ApiResponse(400, null, "Invalid class ID"));
    query.class = classId;
  }

  if (programId) {
    if (!isValidObjectId(programId)) return res.status(400).json(new ApiResponse(400, null, "Invalid program ID"));
    query.program = programId;
  }

  if (semester) {
    const semesterNumber = Number(semester);
    if (!Number.isInteger(semesterNumber) || semesterNumber < 1) {
      return res.status(400).json(new ApiResponse(400, null, "Invalid semester"));
    }
    query.semester = semesterNumber;
  }

  if (typeof examCategory === "string") query.examCategory = examCategory;
  if (typeof status === "string") query.status = status;

  if (typeof search === "string" && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.examName = { $regex: escaped, $options: "i" };
  }

  const exams = await Exam.find(query)
    .populate("class", "className")
    .populate("program", "name code totalSemesters")
    .populate("createdBy", "name email")
    .sort({ academicYear: -1, semester: 1, startDate: 1, createdAt: -1 });

  return res.json(new ApiResponse(200, exams, "Exams fetched successfully"));
});

// =====================================================
// GET SCHOOL EXAMS
// =====================================================

exports.getSchoolExams = asyncHandler(async (req, res) => {
  const { classId } = req.params;
  if (!isValidObjectId(classId)) return res.status(400).json(new ApiResponse(400, null, "Invalid class ID"));

  const { academicYear, examCategory, status } = req.query;
  const query = { institutionType: "SCHOOL", class: classId };

  if (typeof academicYear === "string") query.academicYear = academicYear;
  if (typeof examCategory === "string") query.examCategory = examCategory;
  if (typeof status === "string") query.status = status;

  // FIX: "sequence" field Exam schema mein exist hi nahi karta —
  // sort no-op tha, exams random/insertion order mein aate the.
  // "startDate" se replace kiya (schema mein actually exist karta hai).
  const exams = await Exam.find(query)
    .populate("class", "className")
    .sort({ startDate: 1, createdAt: 1 });

  return res.json(new ApiResponse(200, exams, "School exams fetched successfully"));
});

// =====================================================
// GET COLLEGE EXAMS
// =====================================================

exports.getCollegeExams = asyncHandler(async (req, res) => {
  const { programId, semester } = req.params;
  if (!isValidObjectId(programId)) return res.status(400).json(new ApiResponse(400, null, "Invalid program ID"));

  const semesterNumber = Number(semester);
  if (!Number.isInteger(semesterNumber) || semesterNumber < 1) {
    return res.status(400).json(new ApiResponse(400, null, "Invalid semester"));
  }

  const { academicYear, examCategory, status } = req.query;
  const query = { institutionType: "COLLEGE", program: programId, semester: semesterNumber };

  if (typeof academicYear === "string") query.academicYear = academicYear;
  if (typeof examCategory === "string") query.examCategory = examCategory;
  if (typeof status === "string") query.status = status;

  // FIX: same "sequence" bug as getSchoolExams — replaced with startDate.
  const exams = await Exam.find(query)
    .populate("program", "name code totalSemesters")
    .sort({ startDate: 1, createdAt: 1 });

  return res.json(new ApiResponse(200, exams, "College exams fetched successfully"));
});

// =====================================================
// GET SINGLE EXAM
// =====================================================

exports.getExamById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return res.status(400).json(new ApiResponse(400, null, "Invalid exam ID"));

  const exam = await Exam.findById(id)
    .populate("class", "className")
    .populate("program", "name code totalSemesters")
    .populate("createdBy", "name email")
    .populate("subjects.subject", "name code");

  if (!exam) return res.status(404).json(new ApiResponse(404, null, "Exam not found"));

  return res.json(new ApiResponse(200, exam, "Exam fetched successfully"));
});

// =====================================================
// UPDATE EXAM
// =====================================================

exports.updateExam = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return res.status(400).json(new ApiResponse(400, null, "Invalid exam ID"));

  const exam = await Exam.findById(id);
  if (!exam) return res.status(404).json(new ApiResponse(404, null, "Exam not found"));

  if (exam.status === "LOCKED") {
    return res.status(400).json(new ApiResponse(400, null, "Locked exam cannot be updated"));
  }

  // FIX: PUBLISHED exam ke liye partial lock ab actually enforce hoti
  // hai. Structural/marks-affecting fields (subjects, weightage,
  // calculationMethod, passingType, passingPercentage, examCategory,
  // syllabusType, institutionType, class/program/semester, isFinal,
  // resultContribution) published hone ke baad edit nahi ho sakte —
  // sirf status/dates/metadata allowed hain. Pehle ye block commented
  // tha isliye "published" exam bhi fully editable tha.
  if (exam.status === "PUBLISHED") {
    const attemptedFields = Object.keys(req.body);
    const blockedFields = attemptedFields.filter(
      (field) => !EDITABLE_FIELDS_WHEN_PUBLISHED.has(field)
    );
    if (blockedFields.length > 0) {
      return res.status(400).json(new ApiResponse(
        400, null,
        `Published exam cannot be modified: ${blockedFields.join(", ")}. Only status, dates and basic details can be changed.`
      ));
    }
  }

  const institutionType = req.body.institutionType ?? exam.institutionType;
  const classId = req.body.classId ?? (exam.class ? String(exam.class) : null);
  const programId = req.body.programId ?? (exam.program ? String(exam.program) : null);
  const semester = req.body.semester ?? exam.semester;
  const totalSemesters = req.body.totalSemesters ?? exam.totalSemesters;
  const examName = req.body.examName ?? exam.examName;
  const academicYear = req.body.academicYear ?? exam.academicYear;
  const examCategory = req.body.examCategory ?? exam.examCategory;
  const examCode = req.body.examCode !== undefined ? req.body.examCode : exam.examCode;
  const periodName = req.body.periodName !== undefined ? req.body.periodName : exam.periodName;

  const effectiveClassId = institutionType === "SCHOOL" ? classId : null;
  const effectiveProgramId = institutionType === "COLLEGE" ? programId : null;
  const effectiveSemester = institutionType === "COLLEGE" ? semester : null;
  const effectiveTotalSemesters = institutionType === "COLLEGE" ? totalSemesters : null;

  const validationData = {
    examName,
    academicYear,
    institutionType,
    examCategory,
    classId: effectiveClassId,
    programId: effectiveProgramId,
    semester: effectiveSemester,
    totalSemesters: effectiveTotalSemesters,
    passingPercentage: req.body.passingPercentage ?? exam.passingPercentage,
    startDate: req.body.startDate !== undefined ? req.body.startDate : exam.startDate,
    endDate: req.body.endDate !== undefined ? req.body.endDate : exam.endDate,
    syllabusType: req.body.syllabusType ?? exam.syllabusType,
    calculationMethod: req.body.calculationMethod ?? exam.calculationMethod,
    passingType: req.body.passingType ?? exam.passingType,
    status: req.body.status ?? exam.status,
  };

  const examError = validateExam(validationData);
  if (examError) return res.status(400).json(new ApiResponse(400, null, examError));

  const effectiveWeightage = req.body.weightage !== undefined ? req.body.weightage : exam.weightage;
  const effectiveResultContribution = req.body.resultContribution !== undefined
    ? req.body.resultContribution : exam.resultContribution;
  const effectiveIsFinal = req.body.isFinal !== undefined ? req.body.isFinal : exam.isFinal;

  const combinationError = validateResultCombinationFields({
    weightage: effectiveWeightage,
    resultContribution: effectiveResultContribution,
    isFinal: effectiveIsFinal,
  });
  if (combinationError) return res.status(400).json(new ApiResponse(400, null, combinationError));

  // update path pe bhi sibling exams ke against isFinal/weightage
  // check, khud exam ko excludeExamId se sibling list se hata ke.
  const siblingError = await validateSiblingCombination({
    institutionType,
    classId: effectiveClassId,
    programId: effectiveProgramId,
    semester: effectiveSemester,
    academicYear,
    weightage: effectiveWeightage,
    resultContribution: effectiveResultContribution,
    isFinal: effectiveIsFinal,
    excludeExamId: exam._id,
  });
  if (siblingError) return res.status(400).json(new ApiResponse(400, null, siblingError));

  // FIX: update path pe bhi examCode uniqueness aur category+period
  // duplicate check, khud exam ko excludeExamId se hata ke.
  const examCodeError = await validateExamCodeUniqueness({
    examCode,
    institutionType,
    classId: effectiveClassId,
    programId: effectiveProgramId,
    semester: effectiveSemester,
    academicYear,
    excludeExamId: exam._id,
  });
  if (examCodeError) return res.status(400).json(new ApiResponse(400, null, examCodeError));

  const duplicateCategoryError = await validateDuplicateCategory({
    institutionType,
    classId: effectiveClassId,
    programId: effectiveProgramId,
    semester: effectiveSemester,
    academicYear,
    examCategory,
    periodName,
    excludeExamId: exam._id,
  });
  if (duplicateCategoryError) return res.status(400).json(new ApiResponse(400, null, duplicateCategoryError));

  if (req.body.examName !== undefined) exam.examName = String(req.body.examName).trim();
  if (req.body.examCode !== undefined) exam.examCode = String(req.body.examCode || "").trim().toUpperCase();
  if (req.body.academicYear !== undefined) exam.academicYear = String(req.body.academicYear).trim();

  if (req.body.academicYear !== undefined || req.body.academicSessionId !== undefined) {
    exam.academicSession = await resolveAcademicSessionId({
      academicSessionId: req.body.academicSessionId,
      academicYear: exam.academicYear,
    });
  }

  if (req.body.institutionType !== undefined) {
    exam.institutionType = req.body.institutionType;
    if (exam.institutionType === "SCHOOL") {
      exam.program = null;
      exam.semester = null;
      exam.totalSemesters = null;
    }
    if (exam.institutionType === "COLLEGE") {
      exam.class = null;
    }
  }

  if (req.body.classId !== undefined) {
    exam.class = exam.institutionType === "SCHOOL" ? req.body.classId : null;
  }
  if (req.body.programId !== undefined) {
    exam.program = exam.institutionType === "COLLEGE" ? req.body.programId : null;
  }
  if (req.body.semester !== undefined) {
    exam.semester = exam.institutionType === "COLLEGE" ? Number(req.body.semester) : null;
  }
  if (req.body.totalSemesters !== undefined) {
    exam.totalSemesters = exam.institutionType === "COLLEGE" ? Number(req.body.totalSemesters) : null;
  }

  if (req.body.examCategory !== undefined) exam.examCategory = req.body.examCategory;
  if (req.body.periodName !== undefined) {
    exam.periodName = req.body.periodName ? String(req.body.periodName).trim() : null;
  }

  if (req.body.syllabusType !== undefined) exam.syllabusType = req.body.syllabusType;
  if (req.body.syllabusDescription !== undefined) {
    exam.syllabusDescription = req.body.syllabusDescription
      ? String(req.body.syllabusDescription).trim() : "";
  }

  if (req.body.subjects !== undefined) {
    const subjectError = validateSubjects(req.body.subjects);
    if (subjectError) return res.status(400).json(new ApiResponse(400, null, subjectError));
    exam.subjects = req.body.subjects.map(normalizeSubject);
  }

  if (req.body.calculationMethod !== undefined) exam.calculationMethod = req.body.calculationMethod;
  if (req.body.passingType !== undefined) exam.passingType = req.body.passingType;
  if (req.body.passingPercentage !== undefined) exam.passingPercentage = Number(req.body.passingPercentage);

  if (req.body.weightage !== undefined) exam.weightage = Number(req.body.weightage);
  if (req.body.resultContribution !== undefined) exam.resultContribution = Boolean(req.body.resultContribution);
  if (req.body.isFinal !== undefined) exam.isFinal = Boolean(req.body.isFinal);

  if (req.body.status !== undefined) exam.status = req.body.status;
  if (req.body.startDate !== undefined) exam.startDate = req.body.startDate || null;
  if (req.body.endDate !== undefined) exam.endDate = req.body.endDate || null;

  const updatedExam = await exam.save();

  return res.json(new ApiResponse(200, updatedExam, "Exam updated successfully"));
});

// =====================================================
// COPY EXAM TO ANOTHER CLASS
// =====================================================
// FIX: naya feature — pehle ek hi exam structure (subjects/marks/
// passing/weightage) doosri class ke liye chahiye to admin ko sab
// kuch manually dobara type karna padta tha. Ab ek existing SCHOOL
// exam ka structure ek target class ke liye clone ho sakta hai.
//
// Jo copy hota hai: examCategory, periodName, syllabus, subjects
// (components/maxMarks/passingMarks/weightage sab), calculationMethod,
// passingType/passingPercentage, weightage, resultContribution, isFinal.
//
// Jo KABHI copy nahi hota: koi bhi student marks, Result/FinalResult
// record, enteredBy/updatedBy history, source exam ki _id/status.
// Naya exam hamesha fresh _id, status DRAFT, aur apne naye
// startDate/endDate (null) ke saath banta hai — source exam bilkul
// touch nahi hota.
//
// Sirf school (class-based) exams ke liye — college/semester exams
// ka copy scope mein nahi (semester-structure/program-wise validation
// alag hai, future enhancement ke liye chhoda hai).
exports.copyExam = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return res.status(400).json(new ApiResponse(400, null, "Invalid exam ID"));

  const sourceExam = await Exam.findById(id);
  if (!sourceExam) return res.status(404).json(new ApiResponse(404, null, "Exam not found"));

  if (sourceExam.institutionType !== "SCHOOL" || !sourceExam.class) {
    return res.status(400).json(new ApiResponse(400, null, "Only school class exams can be copied"));
  }

  const { targetClassId, examName, academicYear, academicSessionId } = req.body;

  if (!targetClassId || !isValidObjectId(targetClassId)) {
    return res.status(400).json(new ApiResponse(400, null, "Valid targetClassId is required"));
  }

  const [sourceClass, targetClass] = await Promise.all([
    Class.findById(sourceExam.class).select("school"),
    Class.findById(targetClassId).select("school status"),
  ]);

  if (!targetClass) return res.status(404).json(new ApiResponse(404, null, "Target class not found"));

  if (targetClass.status !== "ACTIVE") {
    return res.status(400).json(new ApiResponse(400, null, "Target class is not active"));
  }

  // FIX: ensure target class belongs to the same school as the source
  // exam's class — prevents an exam structure from one School document
  // being copied into a class belonging to a different School document.
  if (
    sourceClass?.school &&
    targetClass.school &&
    String(sourceClass.school) !== String(targetClass.school)
  ) {
    return res.status(400).json(new ApiResponse(400, null, "Target class belongs to a different school"));
  }

  const resolvedExamName = examName && String(examName).trim()
    ? String(examName).trim()
    : sourceExam.examName;
  const resolvedAcademicYear = academicYear && String(academicYear).trim()
    ? String(academicYear).trim()
    : sourceExam.academicYear;

  // Same validation pipeline createExam uses — a copy can never produce
  // an exam that create() itself wouldn't have allowed.
  const examError = validateExam({
    examName: resolvedExamName,
    academicYear: resolvedAcademicYear,
    institutionType: "SCHOOL",
    examCategory: sourceExam.examCategory,
    classId: targetClassId,
    passingPercentage: sourceExam.passingPercentage,
    startDate: null,
    endDate: null,
    syllabusType: sourceExam.syllabusType,
    calculationMethod: sourceExam.calculationMethod,
    passingType: sourceExam.passingType,
    status: "DRAFT",
  });
  if (examError) return res.status(400).json(new ApiResponse(400, null, examError));

  const combinationError = validateResultCombinationFields({
    weightage: sourceExam.weightage,
    resultContribution: sourceExam.resultContribution,
    isFinal: sourceExam.isFinal,
  });
  if (combinationError) return res.status(400).json(new ApiResponse(400, null, combinationError));

  const siblingError = await validateSiblingCombination({
    institutionType: "SCHOOL",
    classId: targetClassId,
    programId: null,
    semester: null,
    academicYear: resolvedAcademicYear,
    weightage: sourceExam.weightage,
    resultContribution: sourceExam.resultContribution,
    isFinal: sourceExam.isFinal,
  });
  if (siblingError) return res.status(400).json(new ApiResponse(400, null, siblingError));

  const examCodeError = await validateExamCodeUniqueness({
    examCode: sourceExam.examCode,
    institutionType: "SCHOOL",
    classId: targetClassId,
    programId: null,
    semester: null,
    academicYear: resolvedAcademicYear,
  });
  if (examCodeError) return res.status(400).json(new ApiResponse(400, null, examCodeError));

  const duplicateCategoryError = await validateDuplicateCategory({
    institutionType: "SCHOOL",
    classId: targetClassId,
    programId: null,
    semester: null,
    academicYear: resolvedAcademicYear,
    examCategory: sourceExam.examCategory,
    periodName: sourceExam.periodName,
  });
  if (duplicateCategoryError) return res.status(400).json(new ApiResponse(400, null, duplicateCategoryError));

  // Deep-clone subjects (and their components) off the source exam —
  // re-validated/re-normalized through the exact same functions
  // createExam uses, never read from req.body, so student marks/results
  // (which live on separate Result/FinalResult documents keyed by this
  // exam's _id) are structurally impossible to drag along.
  const clonedSubjects = sourceExam.subjects.map((subject) => {
    const plain = subject.toObject ? subject.toObject() : subject;
    return {
      ...plain,
      components: Array.isArray(plain.components)
        ? plain.components.map((component) => ({ ...component }))
        : [],
    };
  });

  const subjectError = validateSubjects(clonedSubjects);
  if (subjectError) return res.status(400).json(new ApiResponse(400, null, subjectError));

  const normalizedSubjects = clonedSubjects.map(normalizeSubject);

  const resolvedAcademicSessionObjectId = await resolveAcademicSessionId({
    academicSessionId,
    academicYear: resolvedAcademicYear,
  });

  const newExam = await Exam.create({
    examName: resolvedExamName,
    examCode: sourceExam.examCode || "",
    academicYear: resolvedAcademicYear,
    academicSession: resolvedAcademicSessionObjectId,
    institutionType: "SCHOOL",
    class: targetClassId,
    program: null,
    semester: null,
    totalSemesters: null,
    examCategory: sourceExam.examCategory,
    periodName: sourceExam.periodName,
    syllabusType: sourceExam.syllabusType,
    syllabusDescription: sourceExam.syllabusDescription,
    subjects: normalizedSubjects,
    calculationMethod: sourceExam.calculationMethod,
    passingType: sourceExam.passingType,
    passingPercentage: sourceExam.passingPercentage,
    weightage: sourceExam.weightage,
    resultContribution: sourceExam.resultContribution,
    isFinal: sourceExam.isFinal,
    status: "DRAFT",
    startDate: null,
    endDate: null,
    createdBy: req.user?._id || null,
  });

  return res.status(201).json(new ApiResponse(201, newExam, "Exam copied successfully"));
});

// =====================================================
// DELETE EXAM
// =====================================================

exports.deleteExam = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return res.status(400).json(new ApiResponse(400, null, "Invalid exam ID"));

  const exam = await Exam.findById(id);
  if (!exam) return res.status(404).json(new ApiResponse(404, null, "Exam not found"));

  if (["PUBLISHED", "LOCKED"].includes(exam.status)) {
    return res.status(400).json(new ApiResponse(400, null, "Published or locked exam cannot be deleted"));
  }

  await Exam.findByIdAndDelete(id);

  return res.json(new ApiResponse(200, null, "Exam deleted successfully"));
});

// =====================================================
// GET COLLEGE SEMESTER STRUCTURE
// =====================================================

exports.getCollegeSemesterStructure = asyncHandler(async (req, res) => {
  const { programId } = req.params;
  if (!isValidObjectId(programId)) return res.status(400).json(new ApiResponse(400, null, "Invalid program ID"));

  const exams = await Exam.find({ institutionType: "COLLEGE", program: programId })
    .select("academicYear semester totalSemesters");

  if (!exams.length) {
    return res.json(new ApiResponse(200, { totalSemesters: 0, semesters: [] }, "No semester structure found"));
  }

  const totalSemesters = Math.max(...exams.map((e) => Number(e.totalSemesters) || 0));

  const semesters = Array.from({ length: totalSemesters }, (_, index) => ({
    semester: index + 1,
    name: `Semester ${index + 1}`,
  }));

  return res.json(new ApiResponse(200, { totalSemesters, semesters }, "Semester structure fetched successfully"));
});
