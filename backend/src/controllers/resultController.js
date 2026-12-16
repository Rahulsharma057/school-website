const mongoose = require("mongoose");

const Result = require("../models/Result");
const Exam = require("../models/Exam");
const TeacherAssignment = require("../models/TeacherAssignment");
const StudentProfile = require("../models/StudentProfile");
const StudentEnrollment = require("../models/StudentEnrollment");
const AcademicSession = require("../models/AcademicSession");
const ExcelJS = require("exceljs");

const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// =====================================================
// COMMON ERROR
// =====================================================

const createValidationError = (message, statusCode = 400) => {
  return Object.assign(new Error(message), {
    statusCode,
  });
};

// =====================================================
// AUTHORIZATION
// =====================================================

// FIX: naya — roles jo kabhi bhi marks entry/authorize nahi kar sakte,
// chahe wo kisi bhi class se "assigned" hi kyun na hon. Pehle
// authorizeExam sirf TEACHER role ko specially handle karta tha aur
// baaki HAR role (STUDENT/PARENT included) ko silently `true` de deta
// tha — matlab ek STUDENT khud apne (ya kisi aur ke) marks enterResult/
// bulkEnterResults se submit kar sakta tha. Ab explicitly block hai.
const RESULT_ENTRY_BLOCKED_ROLES = new Set(["STUDENT", "PARENT"]);

// FIX: ab sectionId optional 3rd param leta hai — same pattern jo
// attendanceController mein already fix hai. sectionId na diya jaaye
// to purana behavior (class ka koi bhi active assignment pass) hi
// chalta hai. sectionId diya jaaye to ek section-specific assignment
// (section: <kisi doosre section ka id>) us section ke liye fail ho
// jaata hai — sirf matching-section ya whole-class (section: null)
// assignment pass karta hai.
const isTeacherAssignedToClass = async (teacherId, classId, sectionId = null) => {
  if (!teacherId || !classId) {
    return false;
  }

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

// Teacher ke saare ACTIVE assignments is class ke liye collect karo —
// batata hai teacher whole-class authorized hai (koi assignment section:
// null) ya sirf kuch specific sections ke liye (section-specific
// assignments only). list/bulk endpoints (jo ek-saath multiple students
// handle karte hain) ye use karte hain taaki section-scoped teacher ko
// sirf apne section ke students mile, poori class nahi.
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

const authorizeExam = async (req, exam, sectionId = null) => {
  // FIX: STUDENT/PARENT jaise roles ko yahin explicitly deny — ye kabhi
  // results write/read (class-level) nahi kar sakte, chahe TEACHER na
  // hon isliye pehle wale generic `true` fallback mein aa jaate the.
  if (RESULT_ENTRY_BLOCKED_ROLES.has(req.user.role)) {
    return false;
  }

  // Admin / principal / other authorized staff roles
  if (req.user.role !== "TEACHER") {
    return true;
  }

  return isTeacherAssignedToClass(req.user._id, exam.class, sectionId);
};

// =====================================================
// SCHOOL EXAM CHECK
// =====================================================

const assertSchoolExam = (exam) => {
  if (exam.institutionType !== "SCHOOL" || !exam.class) {
    throw createValidationError(
      "This operation is only available for school class exams",
    );
  }
};

// =====================================================
// EXAM STATUS GUARD (RESULT ENTRY)
// =====================================================

// FIX: naya — pehle sirf status === "LOCKED" check hota tha, jiska
// matlab DRAFT exam (jiske subjects/marks scheme abhi finalize hi
// nahi hue, ya jo abhi students ke liye open hi nahi hua) mein bhi
// marks enter ho sakte the. Ab sirf OPEN aur PUBLISHED status mein
// hi result entry allowed hai — DRAFT (abhi shuru nahi hua) aur
// LOCKED (final, frozen) dono explicitly block.
const assertExamOpenForResultEntry = (exam) => {
  if (exam.status === "LOCKED") {
    throw createValidationError(
      "Exam is locked — results cannot be modified",
    );
  }

  if (exam.status === "DRAFT") {
    throw createValidationError(
      "Exam is still in draft — open it before entering results",
    );
  }
};

// =====================================================
// STUDENT CLASS VALIDATION
// =====================================================

// FIX: this (and the identical checks inline in bulkEnterResults /
// downloadResultTemplate) used to ONLY check the student's CURRENT
// StudentProfile.class. That's right for a CURRENT exam, but Exam still
// scopes itself by a free-text `academicYear` string rather than a real
// AcademicSession reference — so entering/importing results for an
// OLDER exam, for a student who has SINCE been promoted out of that
// exam's class, silently excluded them (their profile.class had moved
// on). Fixing that properly needs Exam to carry a real academicSession
// reference — a much bigger schema/UI change across exam creation,
// filtering and uniqueness checks — so this is a narrower, additive fix
// instead: a student is eligible if EITHER they're currently in the
// class (unchanged, existing behavior), OR they have a historical
// StudentEnrollment for that class in a session whose own `code` (or
// its legacy `academicYear` string) textually matches this exam's
// academicYear. The additive OR means this can only ever ADD back
// students who were wrongly excluded — it never removes anyone who
// already passed the old check.
const getEligibleStudentUserIdsForExam = async (exam) => {
  const currentlyInClass = await StudentProfile.find({
    class: exam.class,
    status: "ACTIVE",
  }).select("user");

  const eligible = new Set(currentlyInClass.map((s) => String(s.user)));

  if (exam.academicYear) {
    const matchingSessions = await AcademicSession.find({
      $or: [{ code: exam.academicYear }, { academicYear: exam.academicYear }],
    }).select("_id");

    if (matchingSessions.length) {
      const historicalEnrollments = await StudentEnrollment.find({
        class: exam.class,
        academicSession: { $in: matchingSessions.map((s) => s._id) },
        status: { $ne: "LEFT" },
      }).select("student");

      historicalEnrollments.forEach((e) => eligible.add(String(e.student)));
    }
  }

  return eligible;
};

const assertStudentBelongsToClass = async (studentId, classId, exam) => {
  if (!studentId || !classId) {
    throw createValidationError("Student and class are required");
  }

  const student = await StudentProfile.findOne({
    user: studentId,
    class: classId,
    status: "ACTIVE",
  }).select("_id user class");

  if (student) return student;

  // Not currently in the class — fall back to the historical-enrollment
  // check before rejecting outright (see getEligibleStudentUserIdsForExam).
  if (exam) {
    const eligibleIds = await getEligibleStudentUserIdsForExam(exam);
    if (eligibleIds.has(String(studentId))) {
      return StudentProfile.findOne({ user: studentId }).select("_id user class");
    }
  }

  throw createValidationError(
    "Student does not belong to this class or is not active",
  );
};

// =====================================================
// WEIGHTAGE HELPERS
// =====================================================

const getNormalizedComponentWeightages = (components = []) => {
  if (!Array.isArray(components) || !components.length) {
    return [];
  }

  const weights = components.map((component) =>
    Number(component.weightage ?? 0),
  );

  const total = weights.reduce((sum, weight) => sum + weight, 0);

  // No weightage -> equal distribution
  if (total <= 0) {
    const equalWeight = 100 / components.length;

    return components.map(() => equalWeight);
  }

  return weights.map((weight) => (weight / total) * 100);
};

const getNormalizedSubjectWeightages = (subjects = []) => {
  if (!Array.isArray(subjects) || !subjects.length) {
    return [];
  }

  const weights = subjects.map((subject) => Number(subject.weightage ?? 0));

  const total = weights.reduce((sum, weight) => sum + weight, 0);

  // No weightage -> equal distribution
  if (total <= 0) {
    const equalWeight = 100 / subjects.length;

    return subjects.map(() => equalWeight);
  }

  return weights.map((weight) => (weight / total) * 100);
};

// =====================================================
// VALIDATE EXAM CONFIGURATION
// =====================================================

const validateExamConfiguration = (exam) => {
  if (!exam.subjects || !Array.isArray(exam.subjects)) {
    throw createValidationError("Exam subjects are not configured");
  }

  if (!exam.subjects.length) {
    throw createValidationError("Exam must contain at least one subject");
  }

  const subjectIds = new Set();

  for (const subjectDef of exam.subjects) {
    if (!subjectDef.subject) {
      throw createValidationError("Invalid subject configuration in exam");
    }

    const subjectId = String(subjectDef.subject);

    const subjectName = subjectDef.subjectName || subjectId;

    // -------------------------------------------------
    // DUPLICATE SUBJECT
    // -------------------------------------------------

    if (subjectIds.has(subjectId)) {
      throw createValidationError(
        `Duplicate subject found in exam: ${subjectName}`,
      );
    }

    subjectIds.add(subjectId);

    // -------------------------------------------------
    // MAX MARKS
    // -------------------------------------------------

    const subjectMaxMarks = Number(subjectDef.maxMarks);

    if (!Number.isFinite(subjectMaxMarks) || subjectMaxMarks <= 0) {
      throw createValidationError(
        `Invalid maxMarks for subject "${subjectName}"`,
      );
    }

    // -------------------------------------------------
    // SUBJECT PASSING MARKS
    // -------------------------------------------------

    const subjectPassingMarks = Number(subjectDef.passingMarks ?? 0);

    if (
      !Number.isFinite(subjectPassingMarks) ||
      subjectPassingMarks < 0 ||
      subjectPassingMarks > subjectMaxMarks
    ) {
      throw createValidationError(
        `Invalid passingMarks for subject "${subjectName}"`,
      );
    }

    // -------------------------------------------------
    // SUBJECT WEIGHTAGE
    // -------------------------------------------------

    const subjectWeightage = Number(subjectDef.weightage ?? 0);

    if (
      !Number.isFinite(subjectWeightage) ||
      subjectWeightage < 0 ||
      subjectWeightage > 100
    ) {
      throw createValidationError(
        `Invalid weightage for subject "${subjectName}"`,
      );
    }

    // -------------------------------------------------
    // COMPONENT VALIDATION
    // -------------------------------------------------

    const components = Array.isArray(subjectDef.components)
      ? subjectDef.components
      : [];

    if (!components.length) {
      continue;
    }

    const componentNames = new Set();

    for (const component of components) {
      const componentName = String(component?.name || "").trim();

      if (!componentName) {
        throw createValidationError(
          `Component name is required for subject "${subjectName}"`,
        );
      }

      const componentKey = componentName.toLowerCase();

      if (componentNames.has(componentKey)) {
        throw createValidationError(
          `Duplicate component "${componentName}" in subject "${subjectName}"`,
        );
      }

      componentNames.add(componentKey);

      // -----------------------------------------------
      // COMPONENT MAX MARKS
      // -----------------------------------------------

      const maxMarks = Number(component.maxMarks);

      if (!Number.isFinite(maxMarks) || maxMarks <= 0) {
        throw createValidationError(
          `Invalid maxMarks for component "${componentName}" in "${subjectName}"`,
        );
      }

      // -----------------------------------------------
      // COMPONENT PASSING MARKS
      // -----------------------------------------------

      const passingMarks = Number(component.passingMarks ?? 0);

      if (
        !Number.isFinite(passingMarks) ||
        passingMarks < 0 ||
        passingMarks > maxMarks
      ) {
        throw createValidationError(
          `Invalid passingMarks for component "${componentName}" in "${subjectName}"`,
        );
      }

      // -----------------------------------------------
      // COMPONENT WEIGHTAGE
      // -----------------------------------------------

      const weightage = Number(component.weightage ?? 0);

      if (!Number.isFinite(weightage) || weightage < 0 || weightage > 100) {
        throw createValidationError(
          `Invalid weightage for component "${componentName}" in "${subjectName}"`,
        );
      }
    }
  }
};

// =====================================================
// OPTIONAL SUBJECT VALIDATION
// =====================================================

const validateOptionalSubjects = (exam, selectedOptionalSubjects = []) => {
  if (!Array.isArray(selectedOptionalSubjects)) {
    throw createValidationError("selectedOptionalSubjects must be an array");
  }

  const selected = selectedOptionalSubjects.map(String);

  // Duplicate selected subjects
  if (new Set(selected).size !== selected.length) {
    throw createValidationError("Duplicate optional subjects selected");
  }

  const subjectMap = new Map();

  for (const subject of exam.subjects) {
    subjectMap.set(String(subject.subject), subject);
  }

  const selectedSubjects = [];

  for (const subjectId of selected) {
    if (!isValidObjectId(subjectId)) {
      throw createValidationError(`Invalid optional subject ID: ${subjectId}`);
    }

    const subject = subjectMap.get(subjectId);

    if (!subject) {
      throw createValidationError(
        "Selected optional subject does not belong to this exam",
      );
    }

    if (subject.isOptional !== true) {
      throw createValidationError(
        `"${subject.subjectName}" is not an optional subject`,
      );
    }

    selectedSubjects.push(subject);
  }

  // ---------------------------------------------------
  // OPTIONAL GROUP RULE
  // ---------------------------------------------------

  const groups = new Map();

  for (const subject of selectedSubjects) {
    const group = String(subject.optionalGroup || "").trim();

    if (!group) {
      continue;
    }

    if (!groups.has(group)) {
      groups.set(group, []);
    }

    groups.get(group).push(subject);
  }

  for (const [group, subjects] of groups.entries()) {
    if (subjects.length > 1) {
      throw createValidationError(
        `Only one subject can be selected from optional group "${group}"`,
      );
    }
  }

  return selected;
};

// =====================================================
// INPUT MARK VALIDATION
// =====================================================
// FIX: duplicate "INPUT MARK VALIDATION" header comment block hata diya
// (pehle ye do baar likha hua tha, koi functional impact nahi tha lekin
// confusing tha).

const validateInputMarks = (exam, inputMarks = []) => {
  if (!Array.isArray(inputMarks)) {
    throw createValidationError("marks must be an array");
  }

  const subjectMap = new Map(
    exam.subjects.map((subject) => [
      String(subject.subject),
      subject,
    ]),
  );

  const seenSubjects = new Set();

  for (const mark of inputMarks) {
    if (!mark || !mark.subject) {
      throw createValidationError(
        "Each mark entry must contain a valid subject",
      );
    }

    const subjectId = String(mark.subject);

    if (!subjectMap.has(subjectId)) {
      throw createValidationError(
        `Subject "${subjectId}" does not belong to this exam`,
      );
    }

    if (seenSubjects.has(subjectId)) {
      throw createValidationError(
        `Duplicate marks entry found for subject "${subjectId}"`,
      );
    }

    seenSubjects.add(subjectId);

    const subjectDef = subjectMap.get(subjectId);

    // =================================================
    // STATUS
    // =================================================

    // FIX: agar status diya gaya hai to sirf "PRESENT"/"ABSENT" hi
    // valid hai — pehle koi bhi garbage string (e.g. "FOO") silently
    // PRESENT treat ho jaata tha yahan, aur error sirf baad mein
    // calculateResult ke dusre pass mein aata tha. Ab yahin fail-fast.
    const rawStatus = mark.status ? String(mark.status).toUpperCase() : "PRESENT";
    if (!["PRESENT", "ABSENT"].includes(rawStatus)) {
      throw createValidationError(
        `Invalid status "${mark.status}" for subject "${subjectDef.subjectName}"`,
      );
    }
    const status = rawStatus;
    // FIX: write the normalized value back onto the input object. Without
    // this, a lowercase/mixed-case status (e.g. "absent") passed this
    // check but calculateResult() below re-read the original, un-normalized
    // mark.status and rejected it with a confusing "Invalid status" error
    // on its own case-sensitive check — i.e. validation said OK, then the
    // very next step failed on the exact same value.
    mark.status = status;

    // =================================================
    // SIMPLE SUBJECT
    // =================================================

    const components = Array.isArray(subjectDef.components)
      ? subjectDef.components
      : [];

    if (!components.length) {
      if (status === "ABSENT") {
        continue;
      }

      if (
        mark.marksObtained === undefined ||
        mark.marksObtained === null ||
        mark.marksObtained === ""
      ) {
        throw createValidationError(
          `Marks are required for subject "${subjectDef.subjectName}"`,
        );
      }

      const marks = Number(mark.marksObtained);
      const maxMarks = Number(subjectDef.maxMarks);

      if (
        !Number.isFinite(marks) ||
        marks < 0 ||
        marks > maxMarks
      ) {
        throw createValidationError(
          `Invalid marks for "${subjectDef.subjectName}" (max ${maxMarks})`,
        );
      }

      continue;
    }

    // =================================================
    // COMPONENT SUBJECT
    // =================================================

    const inputComponents = Array.isArray(mark.components)
      ? mark.components
      : [];

    const definedComponentMap = new Map();

    for (const component of components) {
      definedComponentMap.set(
        String(component.name).trim().toLowerCase(),
        component,
      );
    }

    const seenComponents = new Set();

    for (const enteredComponent of inputComponents) {
      const componentName = String(
        enteredComponent?.component || "",
      ).trim();

      if (!componentName) {
        throw createValidationError(
          `Invalid component in subject "${subjectDef.subjectName}"`,
        );
      }

      const componentKey = componentName.toLowerCase();

      if (!definedComponentMap.has(componentKey)) {
        throw createValidationError(
          `Component "${componentName}" does not belong to subject "${subjectDef.subjectName}"`,
        );
      }

      if (seenComponents.has(componentKey)) {
        throw createValidationError(
          `Duplicate component "${componentName}" in subject "${subjectDef.subjectName}"`,
        );
      }

      seenComponents.add(componentKey);

      const componentStatus =
        String(
          enteredComponent?.status || "",
        ).toUpperCase() === "ABSENT"
          ? "ABSENT"
          : "PRESENT";

      // FIX: same normalize-in-place fix as the subject-level status above —
      // calculateResult() re-reads enteredComp.status later and needs the
      // uppercase value, not whatever case the client originally sent.
      enteredComponent.status = componentStatus;

      if (componentStatus === "ABSENT") {
        continue;
      }

      if (
        enteredComponent?.marksObtained === undefined ||
        enteredComponent?.marksObtained === null ||
        enteredComponent?.marksObtained === ""
      ) {
        throw createValidationError(
          `Marks are required for component "${componentName}" in subject "${subjectDef.subjectName}"`,
        );
      }

      const marks = Number(
        enteredComponent.marksObtained,
      );

      const maxMarks = Number(
        definedComponentMap.get(componentKey).maxMarks,
      );

      if (
        !Number.isFinite(marks) ||
        marks < 0 ||
        marks > maxMarks
      ) {
        throw createValidationError(
          `Invalid marks for component "${componentName}" in "${subjectName}" (max ${maxMarks})`.replace(
            "${subjectName}",
            subjectDef.subjectName,
          ),
        );
      }
    }
  }
};

// =====================================================
// CALCULATE RESULT
// =====================================================

const calculateResult = (
  exam,
  inputMarks = [],
  selectedOptionalSubjects = [],
) => {
  validateExamConfiguration(exam);

  const selectedOptional = validateOptionalSubjects(
    exam,
    selectedOptionalSubjects,
  );

  validateInputMarks(exam, inputMarks);

  const selectedOptionalSet = new Set(selectedOptional.map(String));

  const finalMarks = [];

  // ===================================================
  // SUBJECT LOOP
  // ===================================================

  for (const subjectDef of exam.subjects) {
    const subjectId = String(subjectDef.subject);

    const isOptional = subjectDef.isOptional === true;

    const selected = selectedOptionalSet.has(subjectId);

    // Optional subject not selected
    if (isOptional && !selected) {
      continue;
    }

    const entered = inputMarks.find(
      (item) => String(item.subject) === subjectId,
    );

    const status = entered?.status || "PRESENT";

    if (!["PRESENT", "ABSENT"].includes(status)) {
      throw createValidationError(
        `Invalid status for "${subjectDef.subjectName}"`,
      );
    }

    const definedComponents = Array.isArray(subjectDef.components)
      ? subjectDef.components
      : [];

    const componentResults = [];

    // =================================================
    // COMPONENT BASED SUBJECT
    // =================================================

    if (definedComponents.length > 0) {
      const enteredComponents = Array.isArray(entered?.components)
        ? entered.components
        : [];

      const enteredComponentMap = new Map();

      for (const item of enteredComponents) {
        enteredComponentMap.set(String(item.component).toLowerCase(), item);
      }

      for (const compDef of definedComponents) {
        const componentName = String(compDef.name);

        const componentKey = componentName.toLowerCase();

        const enteredComp = enteredComponentMap.get(componentKey);

        // ---------------------------------------------
        // ABSENT SUBJECT
        // ---------------------------------------------

        if (status === "ABSENT") {
          componentResults.push({
            component: componentName,
            marksObtained: 0,
            maxMarks: Number(compDef.maxMarks),
            passingMarks: Number(compDef.passingMarks || 0),
            weightage: Number(compDef.weightage || 0),
            status: "ABSENT",
          });

          continue;
        }

        // ---------------------------------------------
        // MISSING COMPONENT
        // ---------------------------------------------

        if (!enteredComp) {
          throw createValidationError(
            `Marks are missing for component "${componentName}" in subject "${subjectDef.subjectName}"`,
          );
        }

        // ---------------------------------------------
        // COMPONENT STATUS
        // ---------------------------------------------

        const componentStatus = enteredComp.status || "PRESENT";

        if (!["PRESENT", "ABSENT"].includes(componentStatus)) {
          throw createValidationError(
            `Invalid status for component "${componentName}" in "${subjectDef.subjectName}"`,
          );
        }

        // ---------------------------------------------
        // COMPONENT ABSENT
        // ---------------------------------------------

        if (componentStatus === "ABSENT") {
          componentResults.push({
            component: componentName,
            marksObtained: 0,
            maxMarks: Number(compDef.maxMarks),
            passingMarks: Number(compDef.passingMarks || 0),
            weightage: Number(compDef.weightage || 0),
            status: "ABSENT",
          });

          continue;
        }

        // ---------------------------------------------
        // MARKS REQUIRED
        // ---------------------------------------------

        if (
          enteredComp.marksObtained === undefined ||
          enteredComp.marksObtained === null ||
          enteredComp.marksObtained === ""
        ) {
          throw createValidationError(
            `Marks are required for component "${componentName}" in subject "${subjectDef.subjectName}"`,
          );
        }

        const marks = Number(enteredComp.marksObtained);

        const maxMarks = Number(compDef.maxMarks);

        if (!Number.isFinite(marks) || marks < 0 || marks > maxMarks) {
          throw createValidationError(
            `Invalid marks for component "${componentName}" in "${subjectDef.subjectName}" (max ${maxMarks})`,
          );
        }

        componentResults.push({
          component: componentName,
          marksObtained: marks,
          maxMarks,
          passingMarks: Number(compDef.passingMarks || 0),
          weightage: Number(compDef.weightage || 0),
          status: "PRESENT",
        });
      }
    }

    // =================================================
    // SUBJECT MARKS
    // =================================================

    let subjectObtained = 0;

    const subjectMax = Number(subjectDef.maxMarks);

    // -------------------------------------------------
    // ABSENT SUBJECT
    // -------------------------------------------------

    if (status === "ABSENT") {
      subjectObtained = 0;
    }

    // -------------------------------------------------
    // COMPONENT BASED SUBJECT
    // -------------------------------------------------
    else if (definedComponents.length > 0) {
      const normalizedWeights =
        getNormalizedComponentWeightages(definedComponents);

      const weightedPercentage = componentResults.reduce(
        (sum, component, index) => {
          if (component.status === "ABSENT") {
            return sum;
          }

          const componentPercentage =
            component.maxMarks > 0
              ? (component.marksObtained / component.maxMarks) * 100
              : 0;

          const weight = Number(normalizedWeights[index] || 0);

          return sum + componentPercentage * (weight / 100);
        },
        0,
      );

      subjectObtained = Number(
        ((weightedPercentage / 100) * subjectMax).toFixed(2),
      );
    }

    // -------------------------------------------------
    // SIMPLE SUBJECT
    // -------------------------------------------------
    else {
      if (
        !entered ||
        entered.marksObtained === undefined ||
        entered.marksObtained === null ||
        entered.marksObtained === ""
      ) {
        throw createValidationError(
          `Marks are missing for subject "${subjectDef.subjectName}"`,
        );
      }

      subjectObtained = Number(entered.marksObtained);

      if (
        !Number.isFinite(subjectObtained) ||
        subjectObtained < 0 ||
        subjectObtained > subjectMax
      ) {
        throw createValidationError(
          `Invalid marks for "${subjectDef.subjectName}" (max ${subjectMax})`,
        );
      }
    }

    // =================================================
    // SUBJECT PERCENTAGE
    // =================================================

    const subjectPercentage =
      subjectMax > 0
        ? Number(((subjectObtained / subjectMax) * 100).toFixed(2))
        : 0;

    // =================================================
    // SUBJECT STATUS
    // =================================================

    let subjectStatus;

    if (status === "ABSENT") {
      subjectStatus = "ABSENT";
    } else {
      const subjectFailed =
        Number(subjectDef.passingMarks || 0) > 0 &&
        subjectObtained < Number(subjectDef.passingMarks);

      const componentFailed = componentResults.some(
        (component) =>
          component.status !== "ABSENT" &&
          Number(component.passingMarks || 0) > 0 &&
          component.marksObtained < component.passingMarks,
      );

      const componentAbsent = componentResults.some(
        (component) => component.status === "ABSENT",
      );

      subjectStatus =
        subjectFailed || componentFailed || componentAbsent ? "FAIL" : "PASS";
    }

    // =================================================
    // SAVE MARK
    // =================================================

    finalMarks.push({
      subject: subjectDef.subject,
      subjectName: subjectDef.subjectName,
      subjectType: subjectDef.subjectType,
      optionalGroup: subjectDef.optionalGroup,
      components: componentResults,
      marksObtained: subjectObtained,
      maxMarks: subjectMax,
      passingMarks: Number(subjectDef.passingMarks || 0),
      percentage: subjectPercentage,
      status: subjectStatus,
    });
  }

  // =====================================================
  // TOTAL RAW MARKS
  // =====================================================

  const totalObtained = Number(
    finalMarks
      .reduce((sum, mark) => sum + Number(mark.marksObtained || 0), 0)
      .toFixed(2),
  );

  const totalMax = Number(
    finalMarks
      .reduce((sum, mark) => sum + Number(mark.maxMarks || 0), 0)
      .toFixed(2),
  );

  // =====================================================
  // FINAL PERCENTAGE
  // =====================================================

  let percentage = 0;

  if (exam.calculationMethod === "WEIGHTED") {
    // IMPORTANT:
    // Sirf selected/final subjects ko normalize
    // karna hai. Unselected optional subjects
    // ka weight include nahi hoga.

    const subjectsForCalculation = exam.subjects.filter((subject) => {
      const id = String(subject.subject);

      if (subject.isOptional === true) {
        return selectedOptionalSet.has(id);
      }

      return true;
    });

    const normalizedWeights = getNormalizedSubjectWeightages(
      subjectsForCalculation,
    );

    let weightedSum = 0;

    subjectsForCalculation.forEach((subject, index) => {
      const resultMark = finalMarks.find(
        (mark) => String(mark.subject) === String(subject.subject),
      );

      if (!resultMark) {
        return;
      }

      const weight = Number(normalizedWeights[index] || 0);

      weightedSum += Number(resultMark.percentage || 0) * (weight / 100);
    });

    percentage = Number(weightedSum.toFixed(2));
  } else {
    percentage =
      totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(2)) : 0;
  }

  // =====================================================
  // FAILED SUBJECTS
  // =====================================================

  const failedSubjects = finalMarks
    .filter((mark) => mark.status === "FAIL" || mark.status === "ABSENT")
    .map((mark) => mark.subject);

  let overallStatus = failedSubjects.length > 0 ? "FAIL" : "PASS";

  // FIX: naya — exam ke apne passingType/passingPercentage (Exam model
  // mein defined hain) pehle kahin use hi nahi ho rahe the. Isse ek
  // student jiska koi individual subject fail nahi hua tha lekin
  // overall percentage exam ke required threshold se kam tha, wo bhi
  // "PASS" ho jaata tha. Ab PERCENTAGE passingType ke liye ye threshold
  // bhi honour hota hai. (passingType "MARKS" already per-subject
  // passingMarks se cover ho raha hai, "NONE" mein koi extra check nahi.)
  if (overallStatus === "PASS" && exam.passingType === "PERCENTAGE") {
    const requiredPercentage = Number(exam.passingPercentage || 0);

    if (requiredPercentage > 0 && percentage < requiredPercentage) {
      overallStatus = "FAIL";
    }
  }

  return {
    marks: finalMarks,
    totalObtained,
    totalMax,
    percentage,
    failedSubjects,
    overallStatus,
  };
};

// =====================================================
// MERGE INCOMING MARKS WITH PREVIOUSLY SAVED RESULT
// =====================================================
// calculateResult() (above) requires every exam subject/component to
// have a value — that's correct for catching genuinely missing marks,
// but it means a caller that submits a PARTIAL row (e.g. an Excel
// import where some columns were left blank because that subject
// hasn't been entered yet, or a client that only resends the subjects
// it changed) would have the ENTIRE student row rejected, silently
// discarding marks that WERE filled in. This fills in any subject/
// component the caller left blank (no key, or "", null, undefined)
// with whatever was already saved for that student+exam, so a partial
// submission only ever adds/updates data — it never has to repeat
// everything already on file, and it never wipes it either.
const mergeMarksWithExisting = (exam, incomingMarks, existingMarks) => {
  const hasValue = (v) => v !== undefined && v !== null && v !== "";

  const incomingBySubject = new Map(
    (Array.isArray(incomingMarks) ? incomingMarks : [])
      .filter((m) => m && m.subject)
      .map((m) => [String(m.subject), m]),
  );

  const existingBySubject = new Map(
    (Array.isArray(existingMarks) ? existingMarks : []).map((m) => [
      String(m.subject),
      m,
    ]),
  );

  return exam.subjects.map((subjectDef) => {
    const subjectId = String(subjectDef.subject);
    const incoming = incomingBySubject.get(subjectId);
    const existing = existingBySubject.get(subjectId);

    const status =
      (incoming?.status && String(incoming.status).toUpperCase()) ||
      (existing?.status && String(existing.status).toUpperCase()) ||
      "PRESENT";

    const components = Array.isArray(subjectDef.components)
      ? subjectDef.components
      : [];

    // -----------------------------------------------
    // COMPONENT-BASED SUBJECT
    // -----------------------------------------------

    if (components.length > 0) {
      if (status === "ABSENT") {
        return {
          subject: subjectDef.subject,
          status,
          components: components.map((compDef) => ({
            component: compDef.name,
            marksObtained: 0,
            status: "ABSENT",
          })),
        };
      }

      const incomingComponents = new Map(
        (Array.isArray(incoming?.components) ? incoming.components : []).map(
          (c) => [String(c.component), c],
        ),
      );

      const existingComponents = new Map(
        (Array.isArray(existing?.components) ? existing.components : []).map(
          (c) => [String(c.component), c],
        ),
      );

      return {
        subject: subjectDef.subject,
        status,
        components: components.map((compDef) => {
          const incomingComp = incomingComponents.get(compDef.name);
          const existingComp = existingComponents.get(compDef.name);

          if (
            String(incomingComp?.status || "").toUpperCase() === "ABSENT"
          ) {
            return { component: compDef.name, marksObtained: 0, status: "ABSENT" };
          }

          if (incomingComp && hasValue(incomingComp.marksObtained)) {
            return {
              component: compDef.name,
              marksObtained: incomingComp.marksObtained,
              status: "PRESENT",
            };
          }

          if (existingComp?.status === "ABSENT") {
            return { component: compDef.name, marksObtained: 0, status: "ABSENT" };
          }

          if (existingComp && hasValue(existingComp.marksObtained)) {
            return {
              component: compDef.name,
              marksObtained: existingComp.marksObtained,
              status: "PRESENT",
            };
          }

          // Never entered before, and not provided now — let
          // calculateResult() throw its normal "marks are required"
          // error instead of guessing a value.
          return { component: compDef.name };
        }),
      };
    }

    // -----------------------------------------------
    // SIMPLE SUBJECT
    // -----------------------------------------------

    if (status === "ABSENT") {
      return { subject: subjectDef.subject, status, marksObtained: 0 };
    }

    if (incoming && hasValue(incoming.marksObtained)) {
      return {
        subject: subjectDef.subject,
        status,
        marksObtained: incoming.marksObtained,
      };
    }

    if (existing && existing.status !== "ABSENT" && hasValue(existing.marksObtained)) {
      return {
        subject: subjectDef.subject,
        status,
        marksObtained: existing.marksObtained,
      };
    }

    return { subject: subjectDef.subject, status };
  });
};

// =====================================================
// ENTER / UPDATE RESULT
// =====================================================

exports.enterResult = asyncHandler(async (req, res) => {
  const {
    examId,
    studentId,
    marks,
    selectedOptionalSubjects = [],
    remarks = "",
  } = req.body;

  // -------------------------------------------------
  // BASIC VALIDATION
  // -------------------------------------------------

  if (!examId || !isValidObjectId(examId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Valid examId is required"));
  }

  if (!studentId || !isValidObjectId(studentId)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Valid studentId is required"));
  }

  if (!Array.isArray(marks)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "marks must be an array"));
  }

  // -------------------------------------------------
  // EXAM
  // -------------------------------------------------

  const exam = await Exam.findById(examId);

  if (!exam) {
    return res.status(404).json(new ApiResponse(404, null, "Exam not found"));
  }

  // -------------------------------------------------
  // AUTHORIZATION
  // -------------------------------------------------
  // FIX: ab exam-config/student-membership validation se PEHLE check
  // hoti hai. Pehle order ulta tha — ek unauthorized teacher (jiska
  // us class se assignment hi nahi tha) bhi assertStudentBelongsToClass
  // tak pahunch jaata tha aur "student belongs to class or not" ye
  // info leak ho sakti thi 403 se pehle. Ab authorization sabse pehli
  // gate hai.
  //
  // FIX: ab student ka section bhi authorization mein factor hota hai —
  // ek teacher jo sirf Section A ke liye assigned hai wo Section B ke
  // student ke marks save nahi kar sakta, chahe dono same class mein
  // hon. Section neutrally pehle hi fetch kar lete hain (koi error
  // throw nahi karta) taaki 403 se pehle "student exists or not" leak
  // na ho — sirf section value authorization check mein use hota hai.
  const studentProfileForAuth = await StudentProfile.findOne({
    user: studentId,
  }).select("section");

  const authorized = await authorizeExam(
    req,
    exam,
    studentProfileForAuth?.section || null,
  );

  if (!authorized) {
    return res
      .status(403)
      .json(new ApiResponse(403, null, "You are not authorized to enter results for this class"));
  }

  // -------------------------------------------------
  // EXAM VALIDATION
  // -------------------------------------------------

  try {
    assertSchoolExam(exam);

    // FIX: LOCKED-only check ki jagah ab DRAFT bhi block hota hai.
    assertExamOpenForResultEntry(exam);

    validateExamConfiguration(exam);

    await assertStudentBelongsToClass(studentId, exam.class, exam);
  } catch (err) {
    return res
      .status(err.statusCode || 400)
      .json(new ApiResponse(err.statusCode || 400, null, err.message));
  }

  // -------------------------------------------------
  // CALCULATE
  // -------------------------------------------------

  const existingResult = await Result.findOne({
    exam: examId,
    student: studentId,
  }).select("marks");

  const mergedMarks = mergeMarksWithExisting(
    exam,
    marks,
    existingResult?.marks || [],
  );

  let calculation;

  try {
    calculation = calculateResult(exam, mergedMarks, selectedOptionalSubjects);
  } catch (err) {
    return res
      .status(err.statusCode || 400)
      .json(new ApiResponse(err.statusCode || 400, null, err.message));
  }

  // -------------------------------------------------
  // SAVE / UPDATE
  // -------------------------------------------------

  const result = await Result.findOneAndUpdate(
    {
      exam: examId,
      student: studentId,
    },
    {
      $set: {
        exam: examId,
        student: studentId,
        class: exam.class,
        academicYear: exam.academicYear,
        academicSession: exam.academicSession,
        periodName: exam.periodName,
        marks: calculation.marks,
        selectedOptionalSubjects,
        totalObtained: calculation.totalObtained,
        totalMax: calculation.totalMax,
        percentage: calculation.percentage,
        failedSubjects: calculation.failedSubjects,
        status: calculation.overallStatus,
        isFinal: exam.isFinal === true,
        remarks,
        updatedBy: req.user._id,
      },

      $setOnInsert: {
        enteredBy: req.user._id,
      },
    },
    {
      new: true,
      upsert: true,
      runValidators: true,
    },
  );

  return res.json(new ApiResponse(200, result, "Result saved successfully"));
});

// =====================================================
// GET MY RESULTS
// =====================================================

exports.getMyResults = asyncHandler(async (req, res) => {
  // -------------------------------------------------
  // STUDENT PROFILE
  // -------------------------------------------------

  const studentProfile = await StudentProfile.findOne({
    user: req.user._id,
    status: "ACTIVE",
  })
    .select("rollNumber fatherName")
    .lean();

  // -------------------------------------------------
  // RESULTS
  // -------------------------------------------------

  const results = await Result.find({
    student: req.user._id,
  })
    .populate(
      "exam",
      "examName academicYear examCategory periodName weightage isFinal resultContribution",
    )
    .populate("class", "className")
    .populate("marks.subject", "name code")
    .sort({
      createdAt: -1,
    })
    .lean();

  // -------------------------------------------------
  // RESPONSE
  // -------------------------------------------------

  const formattedResults = results.map((result) => ({
    ...result,

    student: {
      rollNumber: studentProfile?.rollNumber || "",
      fatherName: studentProfile?.fatherName || "",
    },
  }));

  return res.json(
    new ApiResponse(
      200,
      formattedResults,
      "Results fetched successfully",
    ),
  );
});

// =====================================================
// GET CLASS RESULTS
// =====================================================
exports.getClassResults = asyncHandler(async (req, res) => {
  const { examId } = req.params;

  if (!isValidObjectId(examId)) {
    return res.status(400).json(new ApiResponse(400, null, "Invalid exam ID"));
  }

  const exam = await Exam.findById(examId);

  if (!exam) {
    return res.status(404).json(new ApiResponse(404, null, "Exam not found"));
  }

  try {
    assertSchoolExam(exam);
  } catch (err) {
    return res
      .status(err.statusCode || 400)
      .json(new ApiResponse(err.statusCode || 400, null, err.message));
  }

  const authorized = await authorizeExam(req, exam);

  if (!authorized) {
    return res
      .status(403)
      .json(new ApiResponse(403, null, "You are not authorized to view results for this class"));
  }

  // FIX: naya — ek TEACHER jiska class ke sirf ek specific section
  // (e.g. Section A) se assignment hai, poori class ke results dekh
  // sakta tha (Section B included) kyunki authorizeExam sirf "kisi bhi
  // section ka assignment hai ya nahi" check karta tha. Ab, agar
  // teacher ka koi whole-class (section: null) assignment nahi hai,
  // response sirf unke assigned sections tak restrict hota hai.
  let allowedSectionIds = null; // null => no restriction

  if (req.user.role === "TEACHER") {
    const scope = await getTeacherClassSectionScope(req.user._id, exam.class);

    if (!scope.wholeClass) {
      allowedSectionIds = scope.sectionIds;
    }
  }

  try {
    const results = await Result.find({
      exam: examId,
    })
      .populate("student", "name email")
      .populate("marks.subject", "name code")
      .sort({
        percentage: -1,
      });

    const studentIds = results
      .map((result) => result.student?._id)
      .filter(Boolean);

    const studentProfiles = await StudentProfile.find({
      user: { $in: studentIds },
    })
      .select("user rollNumber fatherName section")
      .lean();

    const profileMap = new Map(
      studentProfiles.map((profile) => [String(profile.user), profile]),
    );

    // =================================================
    // FIX: student ho sakta hai NULL agar referenced
    // User document delete ho chuka ho. Ab safe hai.
    // =================================================

    const visibleResults = allowedSectionIds
      ? results.filter((result) => {
          const studentIdForProfile = result.student?._id
            ? String(result.student._id)
            : String(result.student || "");

          const profile = profileMap.get(studentIdForProfile);

          return (
            profile?.section && allowedSectionIds.has(String(profile.section))
          );
        })
      : results;

    const formattedResults = visibleResults.map((result) => {
      const resultObj = result.toObject();

      const rawStudent = result.student;

      const studentIdForProfile = rawStudent?._id
        ? String(rawStudent._id)
        : String(resultObj.student || "");

      const profile = profileMap.get(studentIdForProfile);

      const studentData = rawStudent
        ? {
            ...rawStudent.toObject(),
            rollNumber: profile?.rollNumber || "",
            fatherName: profile?.fatherName || "",
          }
        : {
            _id: resultObj.student || null,
            name: "Unknown / Deleted Student",
            email: "",
            rollNumber: profile?.rollNumber || "",
            fatherName: profile?.fatherName || "",
          };

      return {
        ...resultObj,
        student: studentData,
      };
    });

    return res.json(
      new ApiResponse(
        200,
        formattedResults,
        "Class results fetched successfully",
      ),
    );
  } catch (err) {
    return res
      .status(err.statusCode || 500)
      .json(
        new ApiResponse(
          err.statusCode || 500,
          null,
          err.message || "Failed to fetch class results",
        ),
      );
  }
});

// =====================================================
// GET STUDENT ACADEMIC RESULT
// =====================================================

exports.getStudentAcademicResult = asyncHandler(async (req, res) => {
  const { studentId, academicYear } = req.query;

  const targetStudent = req.user.role === "STUDENT" ? req.user._id : studentId;

  if (!targetStudent || !isValidObjectId(targetStudent)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "Valid studentId is required"));
  }

  if (!academicYear) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "academicYear is required"));
  }

  const studentProfile = await StudentProfile.findOne({
    user: targetStudent,
    status: "ACTIVE",
  }).select("class section");

  if (!studentProfile?.class) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Student class not found"));
  }

  // FIX: naya — pehle sirf STUDENT role handle ho raha tha (khud ka
  // record dekh sakta hai). Koi bhi TEACHER, chahe wo us student ke
  // class se assigned ho ya na ho, kisi bhi studentId + academicYear
  // ke against pura academic result nikal sakta tha. Ab TEACHER role
  // ke liye class-assignment verify hota hai (section-specific
  // assignment ho to sirf wahi section allowed); STUDENT already apna
  // hi id use karta hai (upar), aur baaki staff roles pehle ki tarah
  // allowed rehte hain.
  if (req.user.role === "TEACHER") {
    const assigned = await isTeacherAssignedToClass(
      req.user._id,
      studentProfile.class,
      studentProfile.section,
    );

    if (!assigned) {
      return res
        .status(403)
        .json(
          new ApiResponse(
            403,
            null,
            "You are not assigned to this student's class",
          ),
        );
    }
  } else if (RESULT_ENTRY_BLOCKED_ROLES.has(req.user.role) && String(req.user._id) !== String(targetStudent)) {
    // e.g. a PARENT/STUDENT trying to view someone else's result
    return res
      .status(403)
      .json(new ApiResponse(403, null, "You are not authorized to view this result"));
  }

  // FIX: "sequence" field Exam schema mein exist hi nahi karta — sort
  // no-op tha, exams random/insertion order mein aate the (same bug
  // already fixed in examController.js/finalResultController.js,
  // missed here). "startDate" se replace kiya — schema mein actually
  // exist karta hai aur exam list/getSchoolExams isi field se sort
  // hote hain, so ordering ab sab jagah consistent hai.
  const exams = await Exam.find({
    academicYear,
    institutionType: "SCHOOL",
    class: studentProfile.class,
  }).sort({
    startDate: 1,
    createdAt: 1,
  });

  const examIds = exams.map((exam) => exam._id);

  const results = await Result.find({
    student: targetStudent,
    class: studentProfile.class,
    academicYear,
    exam: {
      $in: examIds,
    },
  }).populate(
    "exam",
    "examName examCategory periodName weightage isFinal resultContribution",
  );

  const examResults = results.map((result) => ({
    exam: result.exam,
    totalObtained: result.totalObtained,
    totalMax: result.totalMax,
    percentage: result.percentage,
    status: result.status,
  }));

  // -------------------------------------------------
  // FINAL ACADEMIC WEIGHTED PERCENTAGE
  // -------------------------------------------------

  let weightedTotal = 0;
  let totalWeight = 0;

  for (const result of results) {
    const exam = result.exam;

    if (!exam || exam.resultContribution === false) {
      continue;
    }

    const weight = Number(exam.weightage || 0);

    if (weight <= 0) {
      continue;
    }

    weightedTotal += Number(result.percentage || 0) * weight;

    totalWeight += weight;
  }

  const finalPercentage =
    totalWeight > 0 ? Number((weightedTotal / totalWeight).toFixed(2)) : 0;

  const failed = results.some((result) => result.status === "FAIL");

  return res.json(
    new ApiResponse(
      200,
      {
        academicYear,
        exams: examResults,
        finalPercentage,
        finalStatus: failed ? "FAIL" : "PASS",
      },
      "Academic result fetched successfully",
    ),
  );
});

// =====================================================
// DOWNLOAD EXCEL TEMPLATE
// =====================================================

exports.downloadResultTemplate = asyncHandler(async (req, res) => {
  const { examId } = req.params;

  if (!isValidObjectId(examId)) {
    return res.status(400).json(new ApiResponse(400, null, "Invalid exam ID"));
  }

  const exam = await Exam.findById(examId);

  if (!exam) {
    return res.status(404).json(new ApiResponse(404, null, "Exam not found"));
  }

  try {
    assertSchoolExam(exam);

    validateExamConfiguration(exam);
  } catch (err) {
    return res
      .status(err.statusCode || 400)
      .json(new ApiResponse(err.statusCode || 400, null, err.message));
  }

  const authorized = await authorizeExam(req, exam);

  if (!authorized) {
    return res
      .status(403)
      .json(new ApiResponse(403, null, "You are not authorized to download this template"));
  }

  // -------------------------------------------------
  // STUDENTS
  // -------------------------------------------------

  const eligibleUserIds = await getEligibleStudentUserIdsForExam(exam);

  let students = await StudentProfile.find({
    user: { $in: Array.from(eligibleUserIds) },
  })
    .populate("user", "name email")
    .sort({
      rollNumber: 1,
    });

  // FIX: section-scoped teacher (no whole-class assignment) ko sirf
  // apne assigned section ke students ka template milna chahiye — warna
  // wo doosre section ke students ke liye marks import kar sakta tha.
  if (req.user.role === "TEACHER") {
    const scope = await getTeacherClassSectionScope(req.user._id, exam.class);

    if (!scope.wholeClass) {
      students = students.filter(
        (student) =>
          student.section && scope.sectionIds.has(String(student.section)),
      );
    }
  }

  // -------------------------------------------------
  // EXISTING RESULTS
  // -------------------------------------------------

  const existingResults = await Result.find({
    exam: examId,
  });

  const resultMap = new Map(
    existingResults.map((result) => [String(result.student), result]),
  );

  // -------------------------------------------------
  // WORKBOOK
  // -------------------------------------------------

  const workbook = new ExcelJS.Workbook();

  const sheet = workbook.addWorksheet("Results");

  const columns = [
    {
      header: "Student ID",
      key: "studentId",
      width: 26,
    },
    {
      header: "Roll No",
      key: "rollNumber",
      width: 12,
    },
    {
      header: "Student Name",
      key: "studentName",
      width: 28,
    },
  ];

  const columnKeyFor = (subjectId, componentName) => {
    return `${subjectId}__${componentName}`;
  };

  // -------------------------------------------------
  // SUBJECT COLUMNS
  // -------------------------------------------------

  exam.subjects.forEach((subject) => {
    const subjectId = String(subject.subject);

    const components =
      Array.isArray(subject.components) && subject.components.length
        ? subject.components
        : [
            {
              name: "Marks",
              maxMarks: subject.maxMarks,
            },
          ];

    components.forEach((component) => {
      columns.push({
        header: `${subject.subjectName} - ${component.name} (max ${component.maxMarks})`,
        key: columnKeyFor(subjectId, component.name),
        width: 22,
      });
    });
  });

  sheet.columns = columns;

  // -------------------------------------------------
  // STUDENT ROWS
  // -------------------------------------------------

  students.forEach((student) => {
    const studentId = String(student.user?._id || "");

    const existing = resultMap.get(studentId);

    const row = {
      studentId,
      rollNumber: student.rollNumber || "",
      studentName: student.user?.name || "Unknown",
    };

    exam.subjects.forEach((subject) => {
      const subjectId = String(subject.subject);

      const existingSubjectMark = existing?.marks?.find(
        (mark) => String(mark.subject) === subjectId,
      );

      const components =
        Array.isArray(subject.components) && subject.components.length
          ? subject.components
          : [
              {
                name: "Marks",
              },
            ];

      components.forEach((component) => {
        const existingComponent = existingSubjectMark?.components?.find(
          (item) => String(item.component) === String(component.name),
        );

        row[columnKeyFor(subjectId, component.name)] = existingComponent
          ? existingComponent.marksObtained
          : "";
      });
    });

    sheet.addRow(row);
  });

  // -------------------------------------------------
  // HEADER STYLE
  // -------------------------------------------------

  const headerRow = sheet.getRow(1);

  headerRow.font = {
    bold: true,
    color: {
      argb: "FFFFFFFF",
    },
  };

  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: {
      argb: "FF5B21B6",
    },
  };

  headerRow.alignment = {
    vertical: "middle",
    horizontal: "center",
    wrapText: true,
  };

  headerRow.height = 35;

  // -------------------------------------------------
  // LOCK STUDENT ID / ROLL NO / NAME
  // -------------------------------------------------

  ["studentId", "rollNumber", "studentName"].forEach((key) => {
    sheet.getColumn(key).eachCell((cell, rowNumber) => {
      if (rowNumber > 1) {
        cell.protection = {
          locked: true,
        };

        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: {
            argb: "FFF3F0FF",
          },
        };
      }
    });
  });

  // -------------------------------------------------
  // UNLOCK MARK COLUMNS
  // -------------------------------------------------

  exam.subjects.forEach((subject) => {
    const subjectId = String(subject.subject);

    const components =
      Array.isArray(subject.components) && subject.components.length
        ? subject.components
        : [
            {
              name: "Marks",
            },
          ];

    components.forEach((component) => {
      const key = columnKeyFor(subjectId, component.name);

      sheet.getColumn(key).eachCell((cell, rowNumber) => {
        if (rowNumber > 1) {
          cell.protection = {
            locked: false,
          };
        }
      });
    });
  });

  // Excel sheet protection
  await sheet.protect("results", {
    selectLockedCells: true,
    selectUnlockedCells: true,
    formatCells: false,
    formatColumns: false,
    formatRows: false,
    insertColumns: false,
    insertRows: false,
    deleteColumns: false,
    deleteRows: false,
    sort: false,
    autoFilter: false,
  });

  // -------------------------------------------------
  // RESPONSE
  // -------------------------------------------------

  const safeExamName = String(exam.examName || "exam")
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "");

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  );

  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${safeExamName}_template.xlsx"`,
  );

  await workbook.xlsx.write(res);

  return res.end();
});

// =====================================================
// BULK ENTER RESULTS
// =====================================================

exports.bulkEnterResults = asyncHandler(async (req, res) => {
  const { examId, records } = req.body;

  // -------------------------------------------------
  // BASIC VALIDATION
  // -------------------------------------------------

  if (
    !examId ||
    !isValidObjectId(examId) ||
    !Array.isArray(records) ||
    !records.length
  ) {
    return res
      .status(400)
      .json(
        new ApiResponse(400, null, "Valid examId and records are required"),
      );
  }

  // -------------------------------------------------
  // EXAM
  // -------------------------------------------------

  const exam = await Exam.findById(examId);

  if (!exam) {
    return res.status(404).json(new ApiResponse(404, null, "Exam not found"));
  }

  // -------------------------------------------------
  // AUTHORIZATION
  // -------------------------------------------------
  // FIX: yahan bhi authorization ab exam-config validation se pehle.

  const authorized = await authorizeExam(req, exam);

  if (!authorized) {
    return res
      .status(403)
      .json(new ApiResponse(403, null, "You are not authorized to enter results for this class"));
  }

  // -------------------------------------------------
  // VALIDATE EXAM
  // -------------------------------------------------

  try {
    assertSchoolExam(exam);

    // FIX: DRAFT exams ke liye bhi bulk import block.
    assertExamOpenForResultEntry(exam);

    validateExamConfiguration(exam);
  } catch (err) {
    return res
      .status(err.statusCode || 400)
      .json(new ApiResponse(err.statusCode || 400, null, err.message));
  }

  // -------------------------------------------------
  // CLASS STUDENTS
  // -------------------------------------------------

  const validStudentIds = await getEligibleStudentUserIdsForExam(exam);

  // FIX: section-scoped teacher (no whole-class assignment) bulk-import
  // se bhi doosre section ke students ke marks save nahi kar sakta —
  // har record ke studentId ka section neeche loop mein verify hota hai.
  let teacherAllowedSectionIds = null;
  let studentSectionMap = new Map();

  if (req.user.role === "TEACHER") {
    const scope = await getTeacherClassSectionScope(req.user._id, exam.class);

    if (!scope.wholeClass) {
      teacherAllowedSectionIds = scope.sectionIds;

      const profiles = await StudentProfile.find({
        user: { $in: Array.from(validStudentIds) },
      })
        .select("user section")
        .lean();

      studentSectionMap = new Map(
        profiles.map((profile) => [
          String(profile.user),
          profile.section ? String(profile.section) : null,
        ]),
      );
    }
  }

  // -------------------------------------------------
  // EXISTING RESULTS (so a partially-filled Excel row merges with
  // what's already saved instead of wiping/rejecting it — see
  // mergeMarksWithExisting() above)
  // -------------------------------------------------

  const existingResults = await Result.find({ exam: examId });

  const existingResultsByStudent = new Map(
    existingResults.map((result) => [String(result.student), result]),
  );

  // -------------------------------------------------
  // BULK OPERATIONS
  // -------------------------------------------------

  const bulkOps = [];
  const skipped = [];

  const processedStudents = new Set();

  for (const record of records) {
    const {
      studentId,
      marks,
      selectedOptionalSubjects = [],
      remarks = "",
    } = record || {};

    // -----------------------------------------------
    // BASIC ROW VALIDATION
    // -----------------------------------------------

    if (!studentId || !isValidObjectId(studentId) || !Array.isArray(marks)) {
      skipped.push({
        studentId: studentId || "unknown",
        reason: "Invalid row",
      });

      continue;
    }

    const studentKey = String(studentId);

    // -----------------------------------------------
    // STUDENT CLASS
    // -----------------------------------------------

    if (!validStudentIds.has(studentKey)) {
      skipped.push({
        studentId,
        reason: "Student not found in this class",
      });

      continue;
    }

    // -----------------------------------------------
    // SECTION SCOPE (section-restricted teacher only)
    // -----------------------------------------------

    if (teacherAllowedSectionIds) {
      const studentSection = studentSectionMap.get(studentKey);

      if (!studentSection || !teacherAllowedSectionIds.has(studentSection)) {
        skipped.push({
          studentId,
          reason: "Student is not in your assigned section",
        });

        continue;
      }
    }

    // -----------------------------------------------
    // DUPLICATE STUDENT ROW
    // -----------------------------------------------

    if (processedStudents.has(studentKey)) {
      skipped.push({
        studentId,
        reason: "Duplicate student row",
      });

      continue;
    }

    processedStudents.add(studentKey);

    // -----------------------------------------------
    // CALCULATE
    // -----------------------------------------------

    let calculation;

    try {
      const mergedMarks = mergeMarksWithExisting(
        exam,
        marks,
        existingResultsByStudent.get(studentKey)?.marks || [],
      );

      calculation = calculateResult(exam, mergedMarks, selectedOptionalSubjects);
    } catch (err) {
      skipped.push({
        studentId,
        reason: err.message,
      });

      continue;
    }

    // -----------------------------------------------
    // UPSERT
    // -----------------------------------------------

    bulkOps.push({
      updateOne: {
        filter: {
          exam: examId,
          student: studentId,
        },

        update: {
          $set: {
            exam: examId,
            student: studentId,
            class: exam.class,
            academicYear: exam.academicYear,
            academicSession: exam.academicSession,
            periodName: exam.periodName,
            marks: calculation.marks,
            selectedOptionalSubjects,
            totalObtained: calculation.totalObtained,
            totalMax: calculation.totalMax,
            percentage: calculation.percentage,
            failedSubjects: calculation.failedSubjects,
            status: calculation.overallStatus,
            isFinal: exam.isFinal === true,
            remarks,
            updatedBy: req.user._id,
          },

          $setOnInsert: {
            enteredBy: req.user._id,
          },
        },

        upsert: true,
      },
    });
  }

  // -------------------------------------------------
  // WRITE
  // -------------------------------------------------

  let savedCount = 0;
  let insertedCount = 0;
  let modifiedCount = 0;

  if (bulkOps.length) {
    const bulkResult = await Result.bulkWrite(bulkOps, {
      ordered: false,
    });

    insertedCount = Number(bulkResult.upsertedCount || 0);

    modifiedCount = Number(bulkResult.modifiedCount || 0);

    savedCount = insertedCount + modifiedCount;
  }

  // -------------------------------------------------
  // RESPONSE
  // -------------------------------------------------

  return res.json(
    new ApiResponse(
      200,
      {
        savedCount,
        insertedCount,
        modifiedCount,
        skipped,
        totalRecords: records.length,
      },
      `${savedCount} result(s) imported successfully${
        skipped.length ? `, ${skipped.length} skipped` : ""
      }`,
    ),
  );
});
