const mongoose = require("mongoose");

const FinalResult = require("../models/FinalResult");
const Result = require("../models/Result");
const Exam = require("../models/Exam");
const TeacherAssignment = require("../models/TeacherAssignment");
const Subject = require("../models/Subject");
const StudentProfile = require("../models/StudentProfile");

const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");

// =====================================================
// HELPERS
// =====================================================

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// =====================================================
// AUTHORIZATION
// =====================================================

// FIX: ab optional 3rd param (sectionId) leta hai — resultController.js ke
// isTeacherAssignedToClass wale fix jaisa hi pattern. sectionId na diya
// jaaye to purana behavior (class ka koi bhi ACTIVE assignment pass) hi
// chalta hai — isliye authorizeClass (jo sirf "class se assigned hai ya
// nahi" generic gate hai) bina change ke kaam karta rehta hai.
const isTeacherAssignedToClass = async (teacherId, classId, sectionId = null) => {
  if (!teacherId || !classId) return false;

  const query = {
    teacher: teacherId,
    class: classId,
    status: "ACTIVE",
  };

  if (sectionId) {
    query.$or = [{ section: sectionId }, { section: null }];
  }

  const assignment = await TeacherAssignment.findOne(query).select("_id");

  return !!assignment;
};

// FIX: naya — batata hai teacher is class ke liye whole-class
// authorized hai (koi assignment section: null) ya sirf kuch specific
// sections ke liye. generate/list/view handlers ye use karte hain taaki
// ek section-scoped teacher (e.g. sirf Section A) poori class (Section B
// included) ke final results generate/publish/dekh na sake — pehle ye
// scoping bilkul missing thi, authorizeClass sirf "class se koi assignment
// hai ya nahi" check karta tha, section ka factor hi nahi tha.
const getTeacherClassSectionScope = async (teacherId, classId) => {
  const assignments = await TeacherAssignment.find({
    teacher: teacherId,
    class: classId,
    status: "ACTIVE",
  }).select("section");

  const wholeClass = assignments.some((assignment) => !assignment.section);

  const sectionIds = new Set(
    assignments
      .filter((assignment) => assignment.section)
      .map((assignment) => String(assignment.section)),
  );

  return { wholeClass, sectionIds };
};

const authorizeClass = async (req, classId) => {
  if (req.user.role !== "TEACHER") {
    return true;
  }

  return isTeacherAssignedToClass(req.user._id, classId);
};

// =====================================================
// GRADE
// =====================================================

const getGrade = (percentage) => {
  const value = Number(percentage) || 0;

  if (value >= 90) return "A+";
  if (value >= 80) return "A";
  if (value >= 70) return "B+";
  if (value >= 60) return "B";
  if (value >= 50) return "C";
  if (value >= 40) return "D";

  return "F";
};

// =====================================================
// NORMALIZE EXAM IDS
// =====================================================

const normalizeExamIds = (examIds) => {
  if (!Array.isArray(examIds)) {
    return {
      valid: false,
      message: "examIds must be an array",
    };
  }

  if (!examIds.length) {
    return {
      valid: false,
      message: "At least one examId is required",
    };
  }

  const normalized = examIds.map(String);

  const invalidIds = normalized.filter((id) => !isValidObjectId(id));

  if (invalidIds.length) {
    return {
      valid: false,
      message: `Invalid exam ID: ${invalidIds[0]}`,
    };
  }

  const uniqueIds = [...new Set(normalized)];

  if (uniqueIds.length !== normalized.length) {
    return {
      valid: false,
      message: "Duplicate examIds are not allowed",
    };
  }

  return {
    valid: true,
    examIds: uniqueIds,
  };
};

// =====================================================
// VALIDATE SELECTED EXAMS
// =====================================================
// NOTE: ye function abhi kisi exported route se wired nahi hai
// (generic multi-exam final-result path — future use ke liye rakha
// hai). "sequence" bug fix isme bhi kiya taaki jab wire ho, sahi kaam kare.

const validateFinalExams = async ({ classId, academicYear, examIds }) => {
  const normalized = normalizeExamIds(examIds);

  if (!normalized.valid) {
    throw Object.assign(new Error(normalized.message), {
      statusCode: 400,
    });
  }

  const exams = await Exam.find({
    _id: {
      $in: normalized.examIds,
    },
  }).sort({
    startDate: 1,
    createdAt: 1,
  });

  // ---------------------------------------------------
  // ALL REQUESTED EXAMS MUST EXIST
  // ---------------------------------------------------

  if (exams.length !== normalized.examIds.length) {
    const foundIds = new Set(exams.map((exam) => String(exam._id)));

    const missingExamIds = normalized.examIds.filter((id) => !foundIds.has(id));

    throw Object.assign(
      new Error(
        `Some selected exams were not found: ${missingExamIds.join(", ")}`,
      ),
      {
        statusCode: 404,
      },
    );
  }

  // ---------------------------------------------------
  // SAME CLASS
  // ---------------------------------------------------

  const wrongClassExam = exams.find(
    (exam) => String(exam.class) !== String(classId),
  );

  if (wrongClassExam) {
    throw Object.assign(
      new Error(
        `Exam "${wrongClassExam.examName}" does not belong to selected class`,
      ),
      {
        statusCode: 400,
      },
    );
  }

  // ---------------------------------------------------
  // SAME ACADEMIC YEAR
  // ---------------------------------------------------

  const wrongAcademicYearExam = exams.find(
    (exam) => String(exam.academicYear) !== String(academicYear),
  );

  if (wrongAcademicYearExam) {
    throw Object.assign(
      new Error(
        `Exam "${wrongAcademicYearExam.examName}" does not belong to academic year ${academicYear}`,
      ),
      {
        statusCode: 400,
      },
    );
  }

  // ---------------------------------------------------
  // SCHOOL ONLY
  // ---------------------------------------------------

  const nonSchoolExam = exams.find(
    (exam) => exam.institutionType !== "SCHOOL" || !exam.class,
  );

  if (nonSchoolExam) {
    throw Object.assign(
      new Error(
        `Exam "${nonSchoolExam.examName}" is not a valid school class exam`,
      ),
      {
        statusCode: 400,
      },
    );
  }

  // ---------------------------------------------------
  // RESULT CONTRIBUTING EXAMS
  // ---------------------------------------------------

  const contributingExams = exams.filter(
    (exam) => exam.resultContribution !== false,
  );

  if (!contributingExams.length) {
    throw Object.assign(
      new Error("None of the selected exams contribute to the final result"),
      {
        statusCode: 400,
      },
    );
  }

  // ---------------------------------------------------
  // WEIGHTAGE VALIDATION
  // ---------------------------------------------------

  let totalWeightage = 0;

  for (const exam of contributingExams) {
    const weightage = Number(exam.weightage);

    if (!Number.isFinite(weightage) || weightage <= 0 || weightage > 100) {
      throw Object.assign(
        new Error(
          `Invalid weightage for exam "${exam.examName}". Weightage must be between 0 and 100`,
        ),
        {
          statusCode: 400,
        },
      );
    }

    totalWeightage += weightage;
  }

  totalWeightage = Number(totalWeightage.toFixed(2));

  if (totalWeightage !== 100) {
    throw Object.assign(
      new Error(
        `Final result exam weightage must total exactly 100%. Current total is ${totalWeightage}%`,
      ),
      {
        statusCode: 400,
      },
    );
  }

  return {
    exams,
    contributingExams,
    examIds: contributingExams.map((exam) => exam._id),
  };
};

// =====================================================
// ADD SUBJECT DETAILS
// =====================================================

const attachSubjectDetails = async (results) => {
  if (!results || !results.length) {
    return results;
  }

  const subjectIds = [];

  for (const result of results) {
    for (const subject of result.subjects || []) {
      if (subject.subject && isValidObjectId(subject.subject)) {
        subjectIds.push(String(subject.subject));
      }
    }
  }

  const uniqueSubjectIds = [...new Set(subjectIds)];

  if (!uniqueSubjectIds.length) {
    return results;
  }

  const subjects = await Subject.find({
    _id: {
      $in: uniqueSubjectIds,
    },
  })
    .select("_id name code level hasPractical status")
    .lean();

  const subjectMap = new Map(
    subjects.map((subject) => [String(subject._id), subject]),
  );

  for (const result of results) {
    if (!result.subjects) continue;

    result.subjects = result.subjects.map((item) => {
      const subjectId = String(item.subject);

      const subjectDetails = subjectMap.get(subjectId);

      return {
        ...item,

        subject: item.subject,

        subjectName: subjectDetails?.name || "Unknown Subject",

        subjectDetails: subjectDetails || null,
      };
    });
  }

  return results;
};

// =====================================================
// ADD STUDENT DETAILS
// =====================================================

const attachStudentDetails = async (results) => {
  if (!results || !results.length) {
    return results;
  }

  const studentIds = results
    .map((result) => result?.student?._id || result?.student)
    .filter((id) => id && isValidObjectId(id))
    .map(String);

  const uniqueStudentIds = [...new Set(studentIds)];

  if (!uniqueStudentIds.length) {
    return results;
  }

  // FIX: "section" add kiya (select + populate) taaki har final result
  // row ke saath student ka section bhi aaye — admin/teacher UI isse
  // "Section A" jaisa column/filter dikha sakte hain, bina alag query ke.
  const profiles = await StudentProfile.find({
    user: {
      $in: uniqueStudentIds,
    },
  })
    .select("user fatherName motherName rollNumber class section")
    .populate("section", "name")
    .lean();

  const profileMap = new Map(
    profiles.map((profile) => [String(profile.user), profile]),
  );

  return results.map((result) => {
    const studentId = String(result?.student?._id || result?.student);

    const profile = profileMap.get(studentId);

    const studentName = result?.student?.name || "Student";

    return {
      ...result,

      studentName,

      fatherName: profile?.fatherName || "—",

      rollNo: profile?.rollNumber || "—",

      studentProfile: profile || null,
    };
  });
};

// =====================================================
// GET HALF YEARLY + ANNUAL EXAMS
// =====================================================

const getClassFinalExams = async ({ classId, academicYear }) => {
  const exams = await Exam.find({
    class: classId,
    academicYear,
    institutionType: "SCHOOL",
    resultContribution: {
      $ne: false,
    },
  })
    // FIX: "sequence" field Exam schema mein exist nahi karta — sort
    // no-op tha. "startDate" se replace kiya.
    .sort({
      startDate: 1,
      createdAt: 1,
    })
    .lean();

  if (!exams.length) {
    throw Object.assign(
      new Error("No exams found for this class and academic year"),
      {
        statusCode: 404,
      },
    );
  }

  // FIX: pehle ".includes('ANNUAL')" substring-match use ho raha tha,
  // jo "PRE_ANNUAL" ko bhi match kar leta tha ("PRE_ANNUAL".includes
  // ("ANNUAL") === true). Agar class mein PRE_ANNUAL exam ANNUAL se
  // pehle create/date hua ho, to galti se PRE_ANNUAL ko hi "annual"
  // maan liya jaata tha aur asli Annual exam kabhi use hi nahi hota
  // tha. Ab exact category match use kar rahe hain.
  const halfYearly = exams.find((exam) => exam.examCategory === "HALF_YEARLY");

  const annual = exams.find((exam) => exam.examCategory === "ANNUAL");

  if (!halfYearly) {
    throw Object.assign(new Error("Half Yearly exam not found"), {
      statusCode: 404,
    });
  }

  if (!annual) {
    throw Object.assign(new Error("Annual exam not found"), {
      statusCode: 404,
    });
  }

  return {
    halfYearly,
    annual,
  };
};

// =====================================================
// AUTO GENERATE CLASS FINAL RESULT
// HALF YEARLY + ANNUAL
// =====================================================

const generateClassWiseFinalResult = async ({
  classId,
  academicYear,
  halfYearlyExam,
  annualExam,
  generatedBy,
  // FIX: naya — ek section-scoped TEACHER (whole-class assignment nahi
  // hai) ke liye caller ye pass karta hai taaki is function ke andar bhi
  // sirf unke assigned sections ke students process hon. null = no
  // restriction (ADMIN/PRINCIPAL/SUPER_ADMIN, ya whole-class teacher).
  allowedSectionIds = null,
}) => {
  // -------------------------------------------------
  // FIX: Exam.weightage (Half Yearly 30% / Annual 70% jaisa split)
  // pehle is function mein bilkul use hi nahi hota tha — raw marks
  // seedhe add kar diye jaate the, jaise dono exams ka barabar (50/50)
  // weight ho. Ab exam-level weightage se properly combine karte hain,
  // exactly jaise resultController.getStudentAcademicResult karta hai.
  // -------------------------------------------------

  const halfYearlyWeightage = Number(halfYearlyExam.weightage) || 0;
  const annualWeightage = Number(annualExam.weightage) || 0;
  const combinedWeightage = halfYearlyWeightage + annualWeightage;

  // -------------------------------------------------
  // FIX: sirf currently-ACTIVE students ke liye final result generate
  // karte hain — pehle koi student-status filter hi nahi tha, isliye
  // class chhod chuke / inactive students ke liye bhi purane results
  // se stale FinalResult ban jaata tha (bulkEnterResults isi tarah ka
  // safety-filter already use karta hai, yahan missing tha).
  // -------------------------------------------------

  // FIX: "section" added to the select so the section-scope check below
  // can reuse this same query instead of a second round-trip.
  const activeStudents = await StudentProfile.find({
    class: classId,
    status: "ACTIVE",
  }).select("user section");

  const activeStudentIds = new Set(activeStudents.map((s) => String(s.user)));

  const studentSectionMap = new Map(
    activeStudents.map((s) => [String(s.user), s.section ? String(s.section) : null]),
  );

  // -------------------------------------------------
  // GET BOTH EXAM RESULTS
  // -------------------------------------------------

  const results = await Result.find({
    class: classId,
    exam: {
      $in: [halfYearlyExam._id, annualExam._id],
    },
  }).lean();

  if (!results.length) {
    throw Object.assign(
      new Error("No Half Yearly or Annual results found"),
      {
        statusCode: 404,
      },
    );
  }

  // -------------------------------------------------
  // GROUP BY STUDENT
  // -------------------------------------------------

  const studentMap = new Map();

  for (const result of results) {
    const studentId = String(result.student);

    if (!studentMap.has(studentId)) {
      studentMap.set(studentId, {
        halfYearly: null,
        annual: null,
      });
    }

    const student = studentMap.get(studentId);

    if (String(result.exam) === String(halfYearlyExam._id)) {
      student.halfYearly = result;
    }

    if (String(result.exam) === String(annualExam._id)) {
      student.annual = result;
    }
  }

  // -------------------------------------------------
  // BULK OPERATIONS
  // -------------------------------------------------

  const bulkOps = [];
  const generatedStudents = [];
  const skippedStudents = [];

  // FIX: naya — agar ek student ka pehle se (purani/pre-fix generation
  // se, ya kisi Result delete hone ke baad) FinalResult document maujood
  // hai jo in EXACT dono exams (halfYearly + annual) ko sourceExams bata
  // raha hai, lekin ab un dono mein se ek ka Result hi exist nahi karta —
  // to wo FinalResult ab stale hai (uske source data incomplete ho gaya
  // hai) phir bhi PUBLISHED reh kar student ko ek purana/ghalat result
  // dikhata rehta tha, kyunki regenerate sirf is student ko skip kar
  // deta tha, existing document ko touch nahi karta. Record delete nahi
  // karte (real academic data hai) — sirf unpublish, taaki student ko
  // galat result na dikhe, aur admin ko sahi data milne par dobara
  // publish karne ka option rahe.
  const staleUnpublishOps = [];

  // -------------------------------------------------
  // EACH STUDENT
  // -------------------------------------------------

  for (const [studentId, studentResults] of studentMap.entries()) {
    // ------------------------------------------------
    // ACTIVE STUDENT ONLY
    // ------------------------------------------------

    if (!activeStudentIds.has(studentId)) {
      skippedStudents.push({
        studentId,
        reason: "Student is not currently active in this class",
      });

      continue;
    }

    // ------------------------------------------------
    // SECTION SCOPE (section-restricted teacher only)
    // ------------------------------------------------
    // FIX: naya — ek teacher jo sirf ek section (e.g. Section A) ke
    // liye assigned hai, doosre section (Section B) ke students ke
    // liye final result generate nahi kar sakta, chahe dono same class
    // mein hon. Same pattern jo resultController.bulkEnterResults mein
    // already hai.
    if (allowedSectionIds) {
      const studentSection = studentSectionMap.get(studentId);

      if (!studentSection || !allowedSectionIds.has(studentSection)) {
        skippedStudents.push({
          studentId,
          reason: "Student is not in your assigned section",
        });

        continue;
      }
    }

    const halfYearly = studentResults.halfYearly;
    const annual = studentResults.annual;

    // ------------------------------------------------
    // BOTH EXAMS REQUIRED
    // ------------------------------------------------

    if (!halfYearly || !annual) {
      skippedStudents.push({
        studentId,
        reason: !halfYearly
          ? "Half Yearly result missing"
          : "Annual result missing",
      });

      staleUnpublishOps.push({
        updateOne: {
          filter: {
            student: studentId,
            class: classId,
            academicYear,
            isPublished: true,
            sourceExams: { $all: [halfYearlyExam._id, annualExam._id] },
          },
          update: {
            $set: { isPublished: false },
          },
        },
      });

      continue;
    }

    // ------------------------------------------------
    // SUBJECT MAP (raw marks sum — subject-wise breakdown ke liye
    // reference/display purpose se, final % ke liye nahi)
    // ------------------------------------------------

    const subjectMap = new Map();

    const addExamMarks = (result, examType) => {
      if (!result) return;

      for (const mark of result.marks || []) {
        if (!mark.subject) continue;

        const subjectId = String(mark.subject);

        if (!subjectMap.has(subjectId)) {
          subjectMap.set(subjectId, {
            subject: mark.subject,

            halfYearly: {
              obtained: 0,
              max: 0,
            },

            annual: {
              obtained: 0,
              max: 0,
            },

            hasFail: false,
            hasAbsent: false,
          });
        }

        const entry = subjectMap.get(subjectId);

        const obtained = Number(mark.marksObtained) || 0;
        const max = Number(mark.maxMarks) || 0;

        entry[examType].obtained += obtained;
        entry[examType].max += max;

        // FIX: mark.status yahan already exam-level calculateResult()
        // se aata hai, jo us exam ki apni passingMarks/passingType
        // config ke against decide hota hai — isliye hum yahan koi
        // apna hardcoded threshold (jaise "33%") nahi lagate, sirf
        // upstream decision ko carry-forward karte hain.
        if (mark.status === "FAIL") {
          entry.hasFail = true;
        }

        if (mark.status === "ABSENT") {
          entry.hasAbsent = true;
        }
      }
    };

    addExamMarks(halfYearly, "halfYearly");
    addExamMarks(annual, "annual");

    // ------------------------------------------------
    // FINAL SUBJECTS (raw sum — display/reference)
    // ------------------------------------------------

    const subjects = [];

    let totalObtained = 0;
    let totalMax = 0;

    for (const entry of subjectMap.values()) {
      const halfObt = Number(entry.halfYearly.obtained);
      const halfMax = Number(entry.halfYearly.max);

      const annualObt = Number(entry.annual.obtained);
      const annualMax = Number(entry.annual.max);

      const finalObtained = halfObt + annualObt;
      const finalMax = halfMax + annualMax;

      if (finalMax <= 0) {
        continue;
      }

      const percentage = Number(
        ((finalObtained / finalMax) * 100).toFixed(2),
      );

      // FIX: hardcoded "percentage < 33 -> FAIL" magic number hataya —
      // ye exam ki apni configured passing criteria ko override kar
      // deta tha. Ab sirf hasFail/hasAbsent (jo upstream exam-level
      // passingMarks/passingType se aate hain) use hote hain.
      let status = "PASS";

      if (entry.hasAbsent) {
        status = "ABSENT";
      } else if (entry.hasFail) {
        status = "FAIL";
      }

      subjects.push({
        subject: entry.subject,

        marksObtained: Number(finalObtained.toFixed(2)),

        maxMarks: Number(finalMax.toFixed(2)),

        grade: getGrade(percentage),

        status,
      });

      totalObtained += finalObtained;
      totalMax += finalMax;
    }

    // ------------------------------------------------
    // NO SUBJECT
    // ------------------------------------------------

    if (!subjects.length) {
      skippedStudents.push({
        studentId,
        reason: "No valid subject marks found",
      });

      continue;
    }

    // ------------------------------------------------
    // FIX: FINAL PERCENTAGE — ab Half Yearly aur Annual exam ke
    // apne-apne weightage (e.g. 30 / 70) se properly weighted combine
    // hota hai, raw totalObtained/totalMax ke unweighted ratio se
    // nahi. Agar dono exams pe weightage configure hi nahi hai
    // (combinedWeightage 0), tabhi 50/50 equal-split fallback lagta hai.
    // ------------------------------------------------

    const halfYearlyPercentage = Number(halfYearly.percentage) || 0;
    const annualPercentage = Number(annual.percentage) || 0;

    const finalPercentage =
      combinedWeightage > 0
        ? Number(
            (
              (halfYearlyPercentage * halfYearlyWeightage +
                annualPercentage * annualWeightage) /
              combinedWeightage
            ).toFixed(2),
          )
        : Number(
            ((halfYearlyPercentage + annualPercentage) / 2).toFixed(2),
          );

    // ------------------------------------------------
    // OVERALL STATUS — subject-wise fail/absent ke saath-saath
    // dono source exams ka apna overall status (jo un exams ki
    // passingType/passingPercentage config se decide hua tha) bhi
    // consider karte hain.
    // ------------------------------------------------

    const hasAbsent =
      subjects.some((subject) => subject.status === "ABSENT") ||
      halfYearly.status === "ABSENT" ||
      annual.status === "ABSENT";

    const hasFail =
      subjects.some((subject) => subject.status === "FAIL") ||
      halfYearly.status === "FAIL" ||
      annual.status === "FAIL";

    const overallStatus = hasAbsent ? "ABSENT" : hasFail ? "FAIL" : "PASS";

    // ------------------------------------------------
    // UPSERT
    // ------------------------------------------------

    bulkOps.push({
      updateOne: {
        filter: {
          student: studentId,
          class: classId,
          academicYear,
        },

        update: {
          $set: {
            student: studentId,

            class: classId,

            program: null,

            semester: null,

            academicYear,

            sourceExams: [
              halfYearlyExam._id,
              annualExam._id,
            ],

            subjects,

            totalObtained: Number(
              totalObtained.toFixed(2),
            ),

            totalMax: Number(
              totalMax.toFixed(2),
            ),

            percentage: finalPercentage,

            overallGrade: getGrade(finalPercentage),

            status: overallStatus,

            generatedBy,
          },

          // FIX: isPublished sirf naye document pe hi default false set
          // hota hai (upsert-insert). Pehle se PUBLISHED ho chuka
          // FinalResult regenerate karne par uska publish-status
          // accidentally reset nahi hota.
          $setOnInsert: {
            isPublished: false,
          },
        },

        upsert: true,
      },
    });

    generatedStudents.push(studentId);
  }

  // -------------------------------------------------
  // UNPUBLISH STALE FINAL RESULTS
  // -------------------------------------------------
  // Runs even if every student was skipped below — that's exactly the
  // case where a leftover stale FinalResult (generated before its
  // source exam Result was removed/never completed) most needs to stop
  // being shown to the student as a valid published result.

  let unpublishedStaleCount = 0;

  if (staleUnpublishOps.length) {
    const staleResult = await FinalResult.bulkWrite(staleUnpublishOps, {
      ordered: false,
    });

    unpublishedStaleCount = staleResult.modifiedCount || 0;
  }

  // -------------------------------------------------
  // NO BULK OPERATIONS
  // -------------------------------------------------

  if (!bulkOps.length) {
    throw Object.assign(
      new Error(
        unpublishedStaleCount
          ? `No final results could be generated. ${unpublishedStaleCount} stale published result(s) were unpublished because their source exam results are incomplete.`
          : "No final results could be generated",
      ),
      {
        statusCode: 400,
      },
    );
  }

  // -------------------------------------------------
  // SAVE
  // -------------------------------------------------

  const bulkResult = await FinalResult.bulkWrite(
    bulkOps,
    {
      ordered: false,
    },
  );

  return {
    generatedCount: generatedStudents.length,

    studentIds: generatedStudents,

    skippedStudents,

    upsertedCount:
      bulkResult.upsertedCount || 0,

    modifiedCount:
      bulkResult.modifiedCount || 0,

    unpublishedStaleCount,
  };
};

// =====================================================
// GET CLASS FINAL RESULTS
// FINAL + EXAM-WISE RESULTS
// =====================================================

exports.getClassFinalResults = asyncHandler(async (req, res) => {
  const { classId, academicYear, sectionId } = req.query;

  // =====================================================
  // VALIDATION
  // =====================================================

  if (!classId || !isValidObjectId(classId)) {
    return res.status(400).json(
      new ApiResponse(
        400,
        null,
        "Valid classId is required",
      ),
    );
  }

  if (!academicYear || !String(academicYear).trim()) {
    return res.status(400).json(
      new ApiResponse(
        400,
        null,
        "academicYear is required",
      ),
    );
  }

  // FIX: naya — optional explicit section filter. Any role can pass it
  // to narrow the view to one section (e.g. admin reviewing Section A
  // only, or printing one section's report cards at a time). It only
  // ever NARROWS the result set — it never lets a section-restricted
  // teacher see outside their own assigned sections (that check still
  // runs independently below).
  if (sectionId && !isValidObjectId(sectionId)) {
    return res.status(400).json(
      new ApiResponse(400, null, "Invalid section ID"),
    );
  }

  // =====================================================
  // AUTHORIZATION
  // =====================================================

  const authorized = await authorizeClass(
    req,
    classId,
  );

  if (!authorized) {
    return res.status(403).json(
      new ApiResponse(
        403,
        null,
        "You are not assigned to this class",
      ),
    );
  }

  // =====================================================
  // FETCH FINAL RESULTS
  // =====================================================

  let results = await FinalResult.find({
    class: classId,
    academicYear,
  })
    .populate("student", "name email")
    .populate("class", "className")
    // FIX: "sequence" field exist nahi karta Exam schema mein — hataya.
    .populate(
      "sourceExams",
      "examName examCategory weightage",
    )
    .sort({
      percentage: -1,
      createdAt: 1,
    })
    .lean();

  // =====================================================
  // SECTION SCOPE (teacher auto-restriction + optional sectionId filter)
  // =====================================================
  // FIX: naya — ek teacher jo sirf ek section ke liye assigned hai,
  // poori class ke final results nahi dekh sakta — sirf apne section
  // ke students ke results. Same pattern jo resultController.
  // getClassResults mein already hai. Combined ab yahin ek pass mein
  // optional `sectionId` query filter (upar) ke saath — dono sirf
  // NARROW karte hain, kabhi access widen nahi karte.

  if (results.length && (req.user.role === "TEACHER" || sectionId)) {
    const candidateIds = results
      .map((result) => String(result.student?._id || result.student))
      .filter(Boolean);

    const profiles = await StudentProfile.find({
      user: { $in: candidateIds },
    })
      .select("user section")
      .lean();

    const sectionMap = new Map(
      profiles.map((profile) => [
        String(profile.user),
        profile.section ? String(profile.section) : null,
      ]),
    );

    let allowedSectionIds = null;

    if (req.user.role === "TEACHER") {
      const scope = await getTeacherClassSectionScope(req.user._id, classId);

      if (!scope.wholeClass) {
        allowedSectionIds = scope.sectionIds;
      }
    }

    results = results.filter((result) => {
      const studentId = String(result.student?._id || result.student);
      const section = sectionMap.get(studentId);

      if (allowedSectionIds && (!section || !allowedSectionIds.has(section))) {
        return false;
      }

      if (sectionId && section !== String(sectionId)) {
        return false;
      }

      return true;
    });
  }

  // =====================================================
  // NO RESULTS
  // =====================================================

  if (!results.length) {
    return res.json(
      new ApiResponse(
        200,
        [],
        "No final results found for this class and academic year",
      ),
    );
  }

  // =====================================================
  // SUBJECT DETAILS
  // =====================================================

  results = await attachSubjectDetails(results);

  // =====================================================
  // STUDENT DETAILS
  // =====================================================

  results = await attachStudentDetails(results);

  // =====================================================
  // GET SOURCE EXAM IDS
  // =====================================================

  const examIds = [
    ...new Set(
      results.flatMap((result) =>
        (result.sourceExams || []).map(
          (exam) => String(exam._id),
        ),
      ),
    ),
  ];

  const studentIds = results
    .map((result) => result.student?._id)
    .filter(Boolean);

  // =====================================================
  // FETCH ORIGINAL EXAM RESULTS
  // =====================================================

  const examResults = await Result.find({
    class: classId,
    student: {
      $in: studentIds,
    },
    exam: {
      $in: examIds,
    },
  })
    .populate(
      "exam",
      "examName examCategory weightage",
    )
    .lean();

  // =====================================================
  // FETCH SUBJECT DETAILS FOR EXAM RESULTS
  // =====================================================

  const examSubjectIds = [
    ...new Set(
      examResults.flatMap((result) =>
        (result.marks || [])
          .map((mark) => mark.subject)
          .filter(
            (id) =>
              id && isValidObjectId(id),
          )
          .map(String),
      ),
    ),
  ];

  const examSubjects = await Subject.find({
    _id: {
      $in: examSubjectIds,
    },
  })
    .select(
      "_id name code level hasPractical status",
    )
    .lean();

  const examSubjectMap = new Map(
    examSubjects.map((subject) => [
      String(subject._id),
      subject,
    ]),
  );

  // =====================================================
  // GROUP EXAM RESULTS
  // =====================================================

  const examResultMap = new Map();

  for (const result of examResults) {
    const examId = result.exam?._id;

    if (!examId) continue;

    const key = `${String(
      result.student,
    )}_${String(examId)}`;

    examResultMap.set(key, result);
  }

  // =====================================================
  // ATTACH EXAM-WISE MARKS
  // =====================================================

  results = results.map((finalResult) => {
    const studentId = String(
      finalResult.student?._id ||
        finalResult.student,
    );

    const examWiseResults = (
      finalResult.sourceExams || []
    ).map((exam) => {
      const examId = String(exam._id);

      const originalResult =
        examResultMap.get(
          `${studentId}_${examId}`,
        );

      // -----------------------------------------------
      // EXAM TOTAL
      // -----------------------------------------------

      let marksObtained = 0;
      let maxMarks = 0;

      if (originalResult) {
        for (const mark of originalResult.marks || []) {
          marksObtained +=
            Number(mark.marksObtained) || 0;

          maxMarks +=
            Number(mark.maxMarks) || 0;
        }
      }

      // -----------------------------------------------
      // SUBJECTS
      // -----------------------------------------------

      const subjects =
        originalResult?.marks?.map((mark) => {
          const subjectId = String(
            mark.subject,
          );

          const subjectDetails =
            examSubjectMap.get(subjectId);

          return {
            subject: mark.subject,

            subjectName:
              subjectDetails?.name ||
              "Unknown Subject",

            subjectCode:
              subjectDetails?.code ||
              null,

            subjectDetails:
              subjectDetails || null,

            marksObtained:
              Number(mark.marksObtained) || 0,

            maxMarks:
              Number(mark.maxMarks) || 0,

            grade:
              mark.grade || null,

            status:
              mark.status || "PASS",
          };
        }) || [];

      // -----------------------------------------------
      // EXAM RESPONSE
      // -----------------------------------------------

      return {
        examId: exam._id,

        examName:
          exam.examName,

        examCategory:
          exam.examCategory,

        weightage:
          exam.weightage,

        available:
          !!originalResult,

        subjects,

        marksObtained,

        maxMarks,

        percentage:
          maxMarks > 0
            ? Number(
                (
                  (marksObtained /
                    maxMarks) *
                  100
                ).toFixed(2),
              )
            : 0,

        overallGrade:
          originalResult?.overallGrade ||
          null,

        status:
          originalResult?.status || "—",
      };
    });

    return {
      ...finalResult,

      examResults:
        examWiseResults,
    };
  });

  // =====================================================
  // RESPONSE
  // =====================================================

  return res.json(
    new ApiResponse(
      200,
      results,
      "Class final results fetched successfully",
    ),
  );
});

// =====================================================
// GET MY FINAL RESULTS
// =====================================================

exports.getMyFinalResults = asyncHandler(async (req, res) => {
  let results = await FinalResult.find({
    student: req.user._id,

    isPublished: true,
  })
    .populate("student", "name email")
    .populate("class", "className")
    // FIX: "sequence" hataya, exist nahi karta.
    .populate("sourceExams", "examName examCategory weightage")
    .sort({
      createdAt: -1,
    })
    .lean();

  results = await attachSubjectDetails(results);

  results = await attachStudentDetails(results);

  return res.json(
    new ApiResponse(200, results, "Final results fetched successfully"),
  );
});

// =====================================================
// PUBLISH FINAL RESULTS
// =====================================================

exports.publishFinalResults = asyncHandler(async (req, res) => {
  const { classId, academicYear } = req.body;

  if (!classId || !isValidObjectId(classId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Valid classId is required"));
  }

  if (!academicYear || !String(academicYear).trim()) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "academicYear is required"));
  }

  const authorized = await authorizeClass(req, classId);

  if (!authorized) {
    return res
      .status(403)
      .json(new ApiResponse(403, null, "You are not assigned to this class"));
  }

  const existingCount = await FinalResult.countDocuments({
    class: classId,
    academicYear,
  });

  if (existingCount === 0) {
    return res
      .status(404)
      .json(
        new ApiResponse(
          404,
          null,
          "No final results found for this class and academic year",
        ),
      );
  }

  const result = await FinalResult.updateMany(
    {
      class: classId,
      academicYear,
    },
    {
      $set: {
        isPublished: true,
      },
    },
  );

  return res.json(
    new ApiResponse(
      200,
      {
        matchedCount: result.matchedCount || 0,

        modifiedCount: result.modifiedCount || 0,
      },
      "Final results published successfully",
    ),
  );
});

// =====================================================
// GET SINGLE FINAL RESULT
// =====================================================

exports.getFinalResultById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Invalid final result ID"));
  }

  let result = await FinalResult.findById(id)
    .populate("student", "name email")
    .populate("class", "className")
    // FIX: "sequence" hataya, exist nahi karta.
    .populate(
      "sourceExams",
      "examName examCategory weightage resultContribution",
    )
    .lean();

  if (!result) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Final result not found"));
  }

  // FIX: ab class-level check ke saath student ka section bhi factor
  // hota hai — pehle authorizeClass sirf "teacher is class se kisi bhi
  // tarah assigned hai ya nahi" check karta tha, isliye ek Section-A-only
  // teacher Section B ke student ka bhi final result dekh sakta tha.
  if (req.user.role === "TEACHER" && result.class) {
    const studentId = result.student?._id || result.student;

    const studentProfile = await StudentProfile.findOne({
      user: studentId,
    }).select("section");

    const assigned = await isTeacherAssignedToClass(
      req.user._id,
      result.class._id,
      studentProfile?.section || null,
    );

    if (!assigned) {
      return res
        .status(403)
        .json(new ApiResponse(403, null, "You are not assigned to this class"));
    }
  }

  // FIX: naya — pehle koi STUDENT-ownership check hi nahi tha, isliye
  // koi bhi logged-in student sirf ID guess/iterate karke KISI BHI
  // student ka final result dekh sakta tha (aur wo bhi publish hone se
  // pehle). Ab STUDENT role ke liye: sirf apna result, aur sirf jab
  // isPublished true ho (getMyFinalResults ke rules se consistent).
  if (req.user.role === "STUDENT") {
    const isOwner = String(result.student?._id || result.student) === String(req.user._id);

    if (!isOwner || !result.isPublished) {
      return res
        .status(403)
        .json(new ApiResponse(403, null, "This final result is not available to you"));
    }
  }

  const enriched = await attachSubjectDetails([result]);

  result = enriched[0];

  return res.json(
    new ApiResponse(200, result, "Final result fetched successfully"),
  );
});

// =====================================================
// GENERATE FINAL RESULTS (generic entry point)
// =====================================================

exports.generateFinalResults = asyncHandler(async (req, res) => {
  const { classId, academicYear } = req.body;

  if (!classId || !isValidObjectId(classId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Valid classId is required"));
  }

  if (!academicYear || !String(academicYear).trim()) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "academicYear is required"));
  }

  const authorized = await authorizeClass(req, classId);

  if (!authorized) {
    return res
      .status(403)
      .json(new ApiResponse(403, null, "You are not assigned to this class"));
  }

  let exams;

  try {
    exams = await getClassFinalExams({
      classId,
      academicYear,
    });
  } catch (error) {
    return res
      .status(error.statusCode || 400)
      .json(new ApiResponse(error.statusCode || 400, null, error.message));
  }

  // FIX: naya — section-scoped teacher ke liye allowed sections resolve
  // karte hain (null = no restriction: ADMIN/PRINCIPAL/SUPER_ADMIN ya
  // whole-class assignment wala teacher).
  let allowedSectionIds = null;

  if (req.user.role === "TEACHER") {
    const scope = await getTeacherClassSectionScope(req.user._id, classId);

    if (!scope.wholeClass) {
      allowedSectionIds = scope.sectionIds;
    }
  }

  let generated;

  try {
    generated = await generateClassWiseFinalResult({
      classId,
      academicYear,

      halfYearlyExam: exams.halfYearly,

      annualExam: exams.annual,

      generatedBy: req.user._id,

      allowedSectionIds,
    });
  } catch (error) {
    return res
      .status(error.statusCode || 500)
      .json(new ApiResponse(error.statusCode || 500, null, error.message));
  }

  return res.json(
    new ApiResponse(
      200,
      {
        ...generated,

        exams: {
          halfYearly: {
            id: exams.halfYearly._id,

            name: exams.halfYearly.examName,
          },

          annual: {
            id: exams.annual._id,

            name: exams.annual.examName,
          },
        },
      },
      `${generated.generatedCount} final result(s) generated successfully`,
    ),
  );
});

// =====================================================
// SCHOOL FINAL RESULT (HALF YEARLY + ANNUAL, with exam-wise breakdown)
// =====================================================

exports.generateSchoolFinalResult = asyncHandler(async (req, res) => {
  const { classId, academicYear } = req.body;

  // =====================================================
  // VALIDATION
  // =====================================================

  if (!classId || !isValidObjectId(classId)) {
    return res.status(400).json(
      new ApiResponse(
        400,
        null,
        "Valid classId is required"
      )
    );
  }

  if (!academicYear || !String(academicYear).trim()) {
    return res.status(400).json(
      new ApiResponse(
        400,
        null,
        "academicYear is required"
      )
    );
  }

  // =====================================================
  // AUTHORIZATION
  // =====================================================

  const authorized = await authorizeClass(req, classId);

  if (!authorized) {
    return res.status(403).json(
      new ApiResponse(
        403,
        null,
        "You are not assigned to this class"
      )
    );
  }

  // =====================================================
  // FIND HALF YEARLY + ANNUAL
  // =====================================================

  let exams;

  try {
    exams = await getClassFinalExams({
      classId,
      academicYear,
    });
  } catch (error) {
    return res.status(error.statusCode || 400).json(
      new ApiResponse(
        error.statusCode || 400,
        null,
        error.message
      )
    );
  }

  // =====================================================
  // SECTION SCOPE (section-restricted teacher only)
  // =====================================================
  // FIX: same as generateFinalResults — resolve the teacher's section
  // scope so a teacher assigned to only one section can't generate
  // results for the whole class.

  let allowedSectionIds = null;

  if (req.user.role === "TEACHER") {
    const scope = await getTeacherClassSectionScope(req.user._id, classId);

    if (!scope.wholeClass) {
      allowedSectionIds = scope.sectionIds;
    }
  }

  // =====================================================
  // GENERATE FINAL RESULT
  // =====================================================

  let generated;

  try {
    generated = await generateClassWiseFinalResult({
      classId,
      academicYear,

      halfYearlyExam: exams.halfYearly,
      annualExam: exams.annual,

      generatedBy: req.user._id,

      allowedSectionIds,
    });
  } catch (error) {
    console.error(
      "Final result generation error:",
      error.message
    );

    return res.status(error.statusCode || 500).json(
      new ApiResponse(
        error.statusCode || 500,
        null,
        error.message
      )
    );
  }

  // =====================================================
  // FETCH GENERATED FINAL RESULTS
  // =====================================================

  let finalResults = [];

  try {
    finalResults = await FinalResult.find({
      class: classId,
      academicYear,
      student: {
        $in: generated.studentIds,
      },
    })
      .populate("student", "name email")
      .populate("class", "className")
      .populate(
        "sourceExams",
        "examName examCategory weightage"
      )
      .lean();

    finalResults = await attachSubjectDetails(
      finalResults
    );

    finalResults = await attachStudentDetails(
      finalResults
    );
  } catch (error) {
    console.error(
      "Final result fetch error:",
      error.message
    );

    return res.status(500).json(
      new ApiResponse(
        500,
        null,
        "Final results generated but could not be fetched"
      )
    );
  }

  // =====================================================
  // FETCH HALF YEARLY + ANNUAL RESULTS SEPARATELY
  // =====================================================

  let examResults = [];

  try {
    const sourceResults = await Result.find({
      class: classId,
      exam: {
        $in: [
          exams.halfYearly._id,
          exams.annual._id,
        ],
      },
      student: {
        $in: generated.studentIds,
      },
    })
      .lean();

    // ---------------------------------------------------
    // STUDENT-WISE GROUPING
    // ---------------------------------------------------

    const studentMap = new Map();

    for (const result of sourceResults) {
      const studentId = String(result.student);

      if (!studentMap.has(studentId)) {
        studentMap.set(studentId, {
          halfYearly: null,
          annual: null,
        });
      }

      const studentData =
        studentMap.get(studentId);

      if (
        String(result.exam) ===
        String(exams.halfYearly._id)
      ) {
        studentData.halfYearly = result;
      }

      if (
        String(result.exam) ===
        String(exams.annual._id)
      ) {
        studentData.annual = result;
      }
    }

    // ---------------------------------------------------
    // BUILD SEPARATE EXAM RESPONSE
    // ---------------------------------------------------

    for (const [studentId, studentData] of studentMap.entries()) {
      const finalResult = finalResults.find(
        (result) =>
          String(
            result.student?._id || result.student
          ) === studentId
      );

      const student = finalResult?.student || null;

      const formatExamResult = (result, exam) => {
        if (!result) {
          return {
            examId: exam._id,
            examName: exam.examName,
            examCategory: exam.examCategory,
            weightage: exam.weightage,

            available: false,

            totalObtained: 0,
            totalMax: 0,
            percentage: 0,

            subjects: [],
          };
        }

        return {
          examId: exam._id,
          examName: exam.examName,
          examCategory: exam.examCategory,
          weightage: exam.weightage,

          available: true,

          totalObtained:
            Number(result.totalObtained) || 0,

          totalMax:
            Number(result.totalMax) || 0,

          percentage:
            Number(result.percentage) || 0,

          overallGrade:
            result.overallGrade || null,

          status:
            result.status || "PASS",

          subjects: (result.marks || []).map(
            (mark) => ({
              subject: mark.subject,

              marksObtained:
                Number(mark.marksObtained) || 0,

              maxMarks:
                Number(mark.maxMarks) || 0,

              grade:
                mark.grade || null,

              status:
                mark.status || "PASS",
            })
          ),
        };
      };

      examResults.push({
        studentId,

        studentName:
          student?.name || finalResult?.studentName || "Student",

        email:
          student?.email || null,

        fatherName:
          finalResult?.fatherName || "—",

        rollNo:
          finalResult?.rollNo || "—",

        exams: {
          halfYearly: formatExamResult(
            studentData.halfYearly,
            exams.halfYearly
          ),

          annual: formatExamResult(
            studentData.annual,
            exams.annual
          ),
        },

        // ---------------------------------------------
        // FINAL RESULT
        // ---------------------------------------------

        finalResult: finalResult
          ? {
              totalObtained:
                finalResult.totalObtained,

              totalMax:
                finalResult.totalMax,

              percentage:
                finalResult.percentage,

              overallGrade:
                finalResult.overallGrade,

              status:
                finalResult.status,
            }
          : null,
      });
    }
  } catch (error) {
    console.error(
      "Separate exam result fetch error:",
      error.message
    );

    return res.status(500).json(
      new ApiResponse(
        500,
        null,
        "Final results generated but exam-wise results could not be fetched"
      )
    );
  }

  // =====================================================
  // RESPONSE
  // =====================================================

  return res.json(
    new ApiResponse(
      200,
      {
        // ---------------------------------------------
        // GENERATION SUMMARY
        // ---------------------------------------------

        generatedCount:
          generated.generatedCount,

        studentIds:
          generated.studentIds,

        skippedStudents:
          generated.skippedStudents,

        upsertedCount:
          generated.upsertedCount || 0,

        modifiedCount:
          generated.modifiedCount || 0,

        // ---------------------------------------------
        // EXAM FORMAT
        // ---------------------------------------------

        examFormat:
          "HALF_YEARLY_AND_ANNUAL",

        exams: {
          halfYearly: {
            id: exams.halfYearly._id,
            name: exams.halfYearly.examName,
            category:
              exams.halfYearly.examCategory,
            weightage:
              exams.halfYearly.weightage,
          },

          annual: {
            id: exams.annual._id,
            name: exams.annual.examName,
            category:
              exams.annual.examCategory,
            weightage:
              exams.annual.weightage,
          },
        },

        // ---------------------------------------------
        // SEPARATE EXAM RESULTS
        // ---------------------------------------------

        examWiseResults: examResults,

        // ---------------------------------------------
        // FINAL GENERATED RESULTS
        // ---------------------------------------------

        finalResults,
      },

      `${generated.generatedCount} school final result(s) generated successfully`
    )
  );
});
