const mongoose = require("mongoose");
const { randomUUID } = require("crypto");

const StudentFee = require("../models/StudentFee");
const FeeStructure = require("../models/FeeStructure");
const StudentProfile = require("../models/StudentProfile");
const StudentEnrollment = require("../models/StudentEnrollment");
const AcademicSession = require("../models/AcademicSession");
const FeePayment = require("../models/FeePayment");
const TeacherAssignment = require("../models/TeacherAssignment");
const {
  buildComponentFromStructure,
  splitIntoInstallments,
} = require("../utils/feeHelpers");
const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");
const ApiError = require("../helpers/ApiError");

// Shared populate spec for "student" — used everywhere we need name + roll
// number + parent contact (for SMS reminders). Kept in one place so all
// endpoints stay consistent.
const STUDENT_POPULATE = {
  path: "student",
  select: "rollNumber user parent",
  populate: [
    { path: "user", select: "name email" },
    { path: "parent", select: "name phone" },
  ],
};

const SCOPE_POPULATE = [
  { path: "class", select: "className hasSections" },
  { path: "section", select: "name" },
  { path: "academicSession", select: "code name displayName" },
];

// Builds the components array for one student from a structure + optional
// per-student overrides. Shared by single-assign and bulk-assign.
const buildComponentsForStudent = (structure, overridesByComponentId = {}) =>
  structure.components.map((sc) =>
    buildComponentFromStructure(sc, overridesByComponentId[sc.id] || {}),
  );

// Has this structure already contributed its components to this StudentFee
// doc (either as the original assignment or a later merge)?
const structureAlreadyApplied = (studentFee, structureId) =>
  String(studentFee.feeStructure) === String(structureId) ||
  studentFee.additionalStructures.some((id) => String(id) === String(structureId));

// ================= ASSIGN FEE TO ONE STUDENT =================
// body: { studentId, feeStructureId, overrides?: { [componentId]: { totalAmount, installmentCount, waived, ... } } }
//
// FIX: this used to match purely on StudentProfile.class — which is a
// denormalized "current" pointer that moves on with every promotion —
// so a fee generated for an OLDER academic session's structure could
// silently pick up whatever class the student happens to be in TODAY.
// The real source of truth for "is this student actually in the
// class/section this fee structure targets, for the session it
// targets" is their StudentEnrollment, so that's what gets matched now.
exports.assignFeeToStudent = asyncHandler(async (req, res) => {
  const { studentId, feeStructureId, overrides = {} } = req.body;

  if (!studentId) throw new ApiError(400, "studentId is required");
  if (!feeStructureId) throw new ApiError(400, "feeStructureId is required");

  const [student, structure] = await Promise.all([
    StudentProfile.findById(studentId),
    FeeStructure.findById(feeStructureId),
  ]);

  if (!student) throw new ApiError(404, "Student not found");
  if (!structure) throw new ApiError(404, "Fee structure not found");

  const enrollmentQuery = {
    student: student.user,
    academicSession: structure.academicSession,
    class: structure.class,
    status: "ACTIVE",
  };
  if (structure.section) enrollmentQuery.section = structure.section;

  const enrollment = await StudentEnrollment.findOne(enrollmentQuery);

  if (!enrollment) {
    throw new ApiError(
      400,
      structure.section
        ? "This student is not currently enrolled in the exact class/section/session this fee structure targets"
        : "This student is not currently enrolled in the class/session this fee structure targets",
    );
  }

  const existing = await StudentFee.findOne({
    student: studentId,
    academicSession: structure.academicSession,
  });

  if (existing) {
    if (structureAlreadyApplied(existing, structure._id)) {
      throw new ApiError(
        400,
        "This fee structure is already assigned to this student for this academic session",
      );
    }

    // A different structure (e.g. the class-wide one) was already assigned
    // this session — merge this structure's components into that same
    // record instead of creating a second StudentFee for the student.
    const components = buildComponentsForStudent(structure, overrides);
    existing.components.push(...components);
    existing.additionalStructures.push(structure._id);
    existing.recomputeTotals();
    await existing.save();

    return res
      .status(200)
      .json(
        new ApiResponse(200, existing, "Fee structure merged into student's existing fee record"),
      );
  }

  const components = buildComponentsForStudent(structure, overrides);

  const studentFee = new StudentFee({
    student: studentId,
    school: structure.school,
    enrollment: enrollment._id,
    academicSession: structure.academicSession,
    class: structure.class,
    section: enrollment.section || null,
    feeStructure: structure._id,
    academicYear: structure.academicYear,
    components,
  });

  studentFee.recomputeTotals();
  await studentFee.save();

  return res
    .status(201)
    .json(
      new ApiResponse(201, studentFee, "Fee assigned to student successfully"),
    );
});

// ================= BULK-ASSIGN TO A WHOLE CLASS (OR CLASS+SECTION) =================
// body: { feeStructureId } — assigns the structure to every ACTIVE
// StudentEnrollment matching the structure's academicSession + class
// (+ section, if the structure is section-specific), skipping students
// who already have a StudentFee for that session.
exports.bulkAssignFeeToClass = asyncHandler(async (req, res) => {
  const { feeStructureId } = req.body;

  if (!feeStructureId) throw new ApiError(400, "feeStructureId is required");

  const structure = await FeeStructure.findById(feeStructureId);
  if (!structure) throw new ApiError(404, "Fee structure not found");

  const enrollmentQuery = {
    academicSession: structure.academicSession,
    class: structure.class,
    status: "ACTIVE",
  };
  if (structure.section) enrollmentQuery.section = structure.section;

  const enrollments = await StudentEnrollment.find(enrollmentQuery);

  if (!enrollments.length) {
    throw new ApiError(
      400,
      structure.section
        ? "No active students currently enrolled in this exact class/section/session"
        : "No active students currently enrolled in this class for this session",
    );
  }

  const profiles = await StudentProfile.find({ user: { $in: enrollments.map((e) => e.student) } }).select("_id user");
  const profileByUser = new Map(profiles.map((p) => [String(p.user), p]));

  const existingFees = await StudentFee.find({
    student: { $in: profiles.map((p) => p._id) },
    academicSession: structure.academicSession,
  });
  const existingByStudent = new Map(existingFees.map((sf) => [String(sf.student), sf]));

  const newDocs = [];
  const toMerge = [];
  let skippedNoProfile = 0;
  let skippedAlreadyApplied = 0;

  for (const enrollment of enrollments) {
    const profile = profileByUser.get(String(enrollment.student));
    if (!profile) {
      skippedNoProfile += 1; // enrollment exists but StudentProfile doesn't — data inconsistency elsewhere, not this endpoint's job to fix
      continue;
    }

    const existing = existingByStudent.get(String(profile._id));

    if (existing) {
      if (structureAlreadyApplied(existing, structure._id)) {
        skippedAlreadyApplied += 1;
        continue;
      }
      // A different structure already covers this student this session —
      // merge this structure's components into that same record.
      existing.components.push(...buildComponentsForStudent(structure));
      existing.additionalStructures.push(structure._id);
      existing.recomputeTotals();
      toMerge.push(existing);
      continue;
    }

    const components = buildComponentsForStudent(structure);
    const sf = new StudentFee({
      student: profile._id,
      school: structure.school,
      enrollment: enrollment._id,
      academicSession: structure.academicSession,
      class: structure.class,
      section: enrollment.section || null,
      feeStructure: structure._id,
      academicYear: structure.academicYear,
      components,
    });
    sf.recomputeTotals();
    newDocs.push(sf);
  }

  if (newDocs.length) await StudentFee.insertMany(newDocs);
  if (toMerge.length) await Promise.all(toMerge.map((sf) => sf.save()));

  const assignedCount = newDocs.length + toMerge.length;
  const skippedCount = skippedAlreadyApplied + skippedNoProfile;

  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        { assigned: assignedCount, skipped: skippedCount },
        `Fee assigned to ${assignedCount} student(s)${skippedCount ? `, ${skippedCount} skipped (already assigned)` : ""}`,
      ),
    );
});

// ================= STUDENTS ASSIGNABLE FOR A GIVEN STRUCTURE =================
// query: { feeStructureId }
//
// FIX: AssignFeeForm's "single"/"multiple" student pickers used to list
// students by their CURRENT class (StudentProfile.class, a denormalized
// pointer that moves on with every promotion) — completely independent of
// which academic session the chosen fee structure actually targets. Pick a
// structure from a past/future session and the picker would still show
// today's roster for that class, so selecting a student there and hitting
// Assign would hit the exact enrollment-scope check in assignFeeToStudent
// above and fail with "not currently enrolled in the class/session this
// fee structure targets" — even though the student was right there in the
// dropdown. This mirrors bulkAssignFeeToClass's own enrollment+profile
// resolution so the picker and the actual assign call always agree on who
// is eligible, and flags students already covered this session so the
// admin isn't guessing which ones will just error out.
exports.getAssignableStudents = asyncHandler(async (req, res) => {
  const { feeStructureId } = req.query;
  if (!feeStructureId) throw new ApiError(400, "feeStructureId is required");

  const structure = await FeeStructure.findById(feeStructureId);
  if (!structure) throw new ApiError(404, "Fee structure not found");

  const enrollmentQuery = {
    academicSession: structure.academicSession,
    class: structure.class,
    status: "ACTIVE",
  };
  if (structure.section) enrollmentQuery.section = structure.section;

  const enrollments = await StudentEnrollment.find(enrollmentQuery)
    .select("student rollNumber")
    .sort({ rollNumber: 1 });

  const profiles = await StudentProfile.find({ user: { $in: enrollments.map((e) => e.student) } })
    .select("_id user rollNumber")
    .populate("user", "name email");
  const profileByUser = new Map(profiles.map((p) => [String(p.user?._id || p.user), p]));

  const existingFees = await StudentFee.find({
    student: { $in: profiles.map((p) => p._id) },
    academicSession: structure.academicSession,
  }).select("student feeStructure additionalStructures");
  const existingByStudent = new Map(existingFees.map((sf) => [String(sf.student), sf]));

  const students = enrollments
    .map((enrollment) => {
      const profile = profileByUser.get(String(enrollment.student));
      if (!profile) return null; // enrollment exists but no StudentProfile — data inconsistency elsewhere

      const existing = existingByStudent.get(String(profile._id));

      return {
        _id: profile._id,
        user: profile.user,
        rollNumber: enrollment.rollNumber || profile.rollNumber,
        alreadyAssigned: existing ? structureAlreadyApplied(existing, structure._id) : false,
      };
    })
    .filter(Boolean);

  return res.json(new ApiResponse(200, students, "Assignable students fetched successfully"));
});

// ================= GET ONE STUDENT'S FEE (admin/teacher view) =================
exports.getStudentFeeById = asyncHandler(async (req, res) => {
  const studentFee = await StudentFee.findById(req.params.id)
    .populate(STUDENT_POPULATE)
    .populate(SCOPE_POPULATE);

  if (!studentFee) throw new ApiError(404, "Student fee record not found");

  return res.json(
    new ApiResponse(200, studentFee, "Student fee fetched successfully"),
  );
});

// ================= SELF — STUDENT'S OWN FEE =================
exports.getMyFee = asyncHandler(async (req, res) => {
  const profile = await StudentProfile.findOne({ user: req.user._id });
  if (!profile) throw new ApiError(404, "Student profile not found");

  // FIX: this used to just grab the most-recently-CREATED StudentFee for
  // the student, with no session filter — after a promotion that could
  // just as easily be an older session's record as the current one,
  // depending purely on insert order. Prefer the ACTIVE academic
  // session's record; only fall back to "most recent overall" if the
  // student has no fee record for the active session at all.
  const activeSession = await AcademicSession.findOne({ isActive: true }).select("_id");
  let studentFee = null;

  if (activeSession) {
    studentFee = await StudentFee.findOne({ student: profile._id, academicSession: activeSession._id })
      .populate(SCOPE_POPULATE);
  }

  if (!studentFee) {
    studentFee = await StudentFee.findOne({ student: profile._id })
      .populate(SCOPE_POPULATE)
      .sort({ createdAt: -1 });
  }

  if (!studentFee) throw new ApiError(404, "No fee record found for you yet");

  return res.json(
    new ApiResponse(200, studentFee, "Your fee details fetched successfully"),
  );
});

// ================= CUSTOMIZE A STUDENT'S FEE COMPONENT =================
// body: { componentId, totalAmount?, waived?, installmentCount?, installmentStartDate? }
// Recomputes only the UNPAID portion of that component's installments —
// anything already paid is left untouched.
exports.updateStudentFeeComponent = asyncHandler(async (req, res) => {
  const {
    componentId,
    totalAmount,
    waived,
    installmentCount,
    installmentStartDate,
  } = req.body;

  const studentFee = await StudentFee.findById(req.params.id);
  if (!studentFee) throw new ApiError(404, "Student fee record not found");

  const component = studentFee.components.find(
    (c) => c.componentId === componentId,
  );
  if (!component)
    throw new ApiError(404, "Fee component not found on this student's record");

  if (waived !== undefined) component.waived = waived;

  if (totalAmount !== undefined || installmentCount !== undefined) {
    const alreadyPaid = component.installments.reduce(
      (sum, i) => sum + i.paidAmount,
      0,
    );
    const newTotal =
      totalAmount !== undefined ? totalAmount : component.totalAmount;

    if (newTotal < alreadyPaid) {
      throw new ApiError(
        400,
        `New amount (${newTotal}) can't be less than what's already paid (${alreadyPaid})`,
      );
    }

    const remaining = newTotal - alreadyPaid;

    if (component.paymentType === "ONE_TIME") {
      component.installments = [
        {
          installmentNo: 1,
          dueDate: component.installments[0]?.dueDate || null,
          amount: newTotal,
          paidAmount: alreadyPaid,
          status: "PENDING",
        },
      ];
    } else {
      const count = installmentCount || component.installments.length || 1;
      const freshInstallments = splitIntoInstallments(
        remaining,
        count,
        installmentStartDate || new Date(),
      );
      // Keep any already-fully-paid installments as history; rebuild the rest.
      const paidHistory = component.installments.filter(
        (i) => i.paidAmount >= i.amount && i.amount > 0,
      );
      component.installments = [
        ...paidHistory,
        ...freshInstallments.map((inst, idx) => ({
          ...inst,
          installmentNo: paidHistory.length + idx + 1,
        })),
      ];
    }

    component.totalAmount = newTotal;
  }

  studentFee.recomputeTotals();
  await studentFee.save();

  return res.json(
    new ApiResponse(200, studentFee, "Fee component updated successfully"),
  );
});

// ================= ADD A CUSTOM (ONE-OFF) COMPONENT FOR A STUDENT =================
// body: { name, category, paymentType, amount, installmentCount?, installmentStartDate? }
exports.addCustomFeeComponent = asyncHandler(async (req, res) => {
  const {
    name,
    category,
    paymentType,
    amount,
    installmentCount,
    installmentStartDate,
  } = req.body;

  if (!name?.trim()) throw new ApiError(400, "name is required");
  if (!["ONE_TIME", "INSTALLMENT"].includes(paymentType)) {
    throw new ApiError(400, "paymentType must be ONE_TIME or INSTALLMENT");
  }
  if (typeof amount !== "number" || amount < 0)
    throw new ApiError(400, "amount must be a non-negative number");

  const studentFee = await StudentFee.findById(req.params.id);
  if (!studentFee) throw new ApiError(404, "Student fee record not found");

  const installments =
    paymentType === "ONE_TIME"
      ? [
          {
            installmentNo: 1,
            dueDate: null,
            amount,
            paidAmount: 0,
            status: "PENDING",
          },
        ]
      : splitIntoInstallments(
          amount,
          installmentCount || 1,
          installmentStartDate || new Date(),
        );

  studentFee.components.push({
    componentId: randomUUID(),
    name,
    category: category || "OTHER",
    paymentType,
    totalAmount: amount,
    waived: false,
    isCustom: true,
    installments,
  });

  studentFee.recomputeTotals();
  await studentFee.save();

  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        studentFee,
        "Custom fee component added successfully",
      ),
    );
});

// ================= REMOVE A CUSTOM COMPONENT (only unpaid, only custom ones) =================
exports.removeCustomFeeComponent = asyncHandler(async (req, res) => {
  const { componentId } = req.params;

  const studentFee = await StudentFee.findById(req.params.id);
  if (!studentFee) throw new ApiError(404, "Student fee record not found");

  const component = studentFee.components.find(
    (c) => c.componentId === componentId,
  );
  if (!component) throw new ApiError(404, "Fee component not found");
  if (!component.isCustom)
    throw new ApiError(
      400,
      "Only custom (non-structure) components can be removed",
    );

  const paid = component.installments.reduce((sum, i) => sum + i.paidAmount, 0);
  if (paid > 0)
    throw new ApiError(
      400,
      "Cannot remove — payments already made against this component",
    );

  studentFee.components = studentFee.components.filter(
    (c) => c.componentId !== componentId,
  );
  studentFee.recomputeTotals();
  await studentFee.save();

  return res.json(
    new ApiResponse(
      200,
      studentFee,
      "Custom fee component removed successfully",
    ),
  );
});

// ================= CLASS FEE SUMMARY (admin dashboard list) =================
// Accepts either the real academicSessionId or the legacy academicYear
// string (backward compatible) — academicSessionId takes precedence.
// NEW: optional sectionId narrows it to one section instead of the
// whole class.
exports.getClassFeeSummary = asyncHandler(async (req, res) => {
  const { classId, academicYear, academicSession, sectionId } = req.query;
  if (!classId || (!academicYear && !academicSession))
    throw new ApiError(400, "classId and academicSession (or academicYear) are required");

  const filter = { class: classId };
  if (academicSession) filter.academicSession = academicSession;
  else filter.academicYear = academicYear;
  if (sectionId) filter.section = sectionId;

  const records = await StudentFee.find(filter)
    .populate({
      path: "student",
      select: "rollNumber user",
      populate: { path: "user", select: "name email" },
    })
    .select("student section totalAmount totalPaid totalDue status")
    .sort({ totalDue: -1 });

  return res.json(
    new ApiResponse(200, records, "Class fee summary fetched successfully"),
  );
});

// ================= DUE LIST (across classes, optionally filtered) =================
exports.getDueList = asyncHandler(async (req, res) => {
  const { classId, academicYear, academicSession, sectionId, onlyOverdue } = req.query;

  const filter = { totalDue: { $gt: 0 } };
  if (classId) filter.class = classId;
  if (academicSession) filter.academicSession = academicSession;
  else if (academicYear) filter.academicYear = academicYear;
  if (sectionId) filter.section = sectionId;

  let records = await StudentFee.find(filter)
    .populate(STUDENT_POPULATE)
    .populate(SCOPE_POPULATE)
    .sort({ totalDue: -1 });

  if (onlyOverdue === "true") {
    const now = new Date();
    records = records.filter((r) =>
      r.components.some(
        (c) =>
          !c.waived &&
          c.installments.some(
            (i) => i.status !== "PAID" && i.dueDate && i.dueDate < now,
          ),
      ),
    );
  }

  return res.json(
    new ApiResponse(200, records, "Due list fetched successfully"),
  );
});

// ================= GET FEE BY STUDENT ID (for the collect-payment picker) =================
exports.getStudentFeeByStudentId = asyncHandler(async (req, res) => {
  // Same fix as getMyFee — prefer the active session's record over
  // whichever record happens to be the most recently created one.
  const activeSession = await AcademicSession.findOne({ isActive: true }).select("_id");
  let studentFee = null;

  if (activeSession) {
    studentFee = await StudentFee.findOne({ student: req.params.studentId, academicSession: activeSession._id })
      .populate(STUDENT_POPULATE)
      .populate(SCOPE_POPULATE);
  }

  if (!studentFee) {
    studentFee = await StudentFee.findOne({ student: req.params.studentId })
      .sort({ createdAt: -1 })
      .populate(STUDENT_POPULATE)
      .populate(SCOPE_POPULATE);
  }

  if (!studentFee)
    throw new ApiError(404, "No fee record found for this student");

  // FIX: this route allows TEACHER alongside the admin-tier roles, but
  // had no check that the requesting teacher is actually assigned to
  // this student's class — same gap confirmed live on the equivalent
  // attendance route and fixed there; closed here too even though this
  // particular endpoint isn't currently called by any frontend page,
  // since it's still reachable by a direct API call.
  if (req.user.role === "TEACHER") {
    const assignment = await TeacherAssignment.findOne({
      teacher: req.user._id,
      class: studentFee.class,
      status: "ACTIVE",
    });
    if (!assignment) {
      throw new ApiError(403, "You are not assigned to this student's class");
    }
  }

  return res.json(
    new ApiResponse(200, studentFee, "Student fee fetched successfully"),
  );
});

// ================= FEE DASHBOARD (overall + class-wise + month-wise) =================
// query: academicYear? | academicSession?, classId?, from?, to?
// - "overall" + "classWise" come from StudentFee (current snapshot of
//   totals) filtered by academicYear/classId.
// - "monthWise" comes from FeePayment (actual transactions) filtered by
//   date range, and — if academicYear/classId given — joined against
//   StudentFee to scope it to the same year/class.
// classWise deliberately returns only classId (no populated name) — the
// frontend already has the classes list loaded for its filters and merges
// the label itself, avoiding a guess about the Class model's exact name.
exports.getFeeDashboard = asyncHandler(async (req, res) => {
  const { academicYear, academicSession, classId, from, to } = req.query;

  const sfMatch = {};
  if (academicSession) sfMatch.academicSession = new mongoose.Types.ObjectId(academicSession);
  else if (academicYear) sfMatch.academicYear = academicYear;
  if (classId) sfMatch.class = new mongoose.Types.ObjectId(classId);

  const [overallAgg, classWiseAgg] = await Promise.all([
    StudentFee.aggregate([
      { $match: sfMatch },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: "$totalAmount" },
          totalPaid: { $sum: "$totalPaid" },
          totalDue: { $sum: "$totalDue" },
          totalStudents: { $sum: 1 },
        },
      },
    ]),
    StudentFee.aggregate([
      { $match: sfMatch },
      {
        $group: {
          _id: "$class",
          totalAmount: { $sum: "$totalAmount" },
          totalPaid: { $sum: "$totalPaid" },
          totalDue: { $sum: "$totalDue" },
          studentCount: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          classId: "$_id",
          totalAmount: 1,
          totalPaid: 1,
          totalDue: 1,
          studentCount: 1,
        },
      },
      { $sort: { totalAmount: -1 } },
    ]),
  ]);

  const overall = overallAgg[0]
    ? {
        totalAmount: overallAgg[0].totalAmount,
        totalPaid: overallAgg[0].totalPaid,
        totalDue: overallAgg[0].totalDue,
        totalStudents: overallAgg[0].totalStudents,
      }
    : { totalAmount: 0, totalPaid: 0, totalDue: 0, totalStudents: 0 };
  overall.collectionPercent =
    overall.totalAmount > 0
      ? Math.round((overall.totalPaid / overall.totalAmount) * 100)
      : 0;

  // ---- Month-wise, from actual payment transactions ----
  const paymentMatch = {};
  if (from || to) {
    paymentMatch.paymentDate = {};
    if (from) paymentMatch.paymentDate.$gte = new Date(from);
    if (to) {
      const toDate = new Date(to);
      toDate.setHours(23, 59, 59, 999);
      paymentMatch.paymentDate.$lte = toDate;
    }
  }

  const monthPipeline = [{ $match: paymentMatch }];

  if (academicYear || academicSession || classId) {
    // "studentfees" is Mongoose's default pluralized collection name for
    // the StudentFee model — only join when actually needed for filtering.
    monthPipeline.push(
      {
        $lookup: {
          from: "studentfees",
          localField: "studentFee",
          foreignField: "_id",
          as: "sf",
        },
      },
      { $unwind: "$sf" },
    );
    const sfFilter = {};
    if (academicSession) sfFilter["sf.academicSession"] = new mongoose.Types.ObjectId(academicSession);
    else if (academicYear) sfFilter["sf.academicYear"] = academicYear;
    if (classId) sfFilter["sf.class"] = new mongoose.Types.ObjectId(classId);
    monthPipeline.push({ $match: sfFilter });
  }

  monthPipeline.push(
    {
      $group: {
        _id: {
          year: { $year: "$paymentDate" },
          month: { $month: "$paymentDate" },
        },
        totalCollected: { $sum: "$amountPaid" },
      },
    },
    { $sort: { "_id.year": 1, "_id.month": 1 } },
  );

  const monthWiseAgg = await FeePayment.aggregate(monthPipeline);

  const MONTH_NAMES = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const monthWise = monthWiseAgg.map((m) => ({
    month: `${m._id.year}-${String(m._id.month).padStart(2, "0")}`,
    label: `${MONTH_NAMES[m._id.month - 1]} '${String(m._id.year).slice(2)}`,
    totalCollected: m.totalCollected,
  }));

  return res.json(
    new ApiResponse(
      200,
      { overall, classWise: classWiseAgg, monthWise },
      "Dashboard stats fetched successfully",
    ),
  );
});
// ================= MY CLASS FEE SUMMARY (teacher, read-only, own class only) =================
// Resolves the teacher's own assigned class server-side — never trusts a
// classId from the client — so a teacher can only ever see their own
// class's fee data, unlike getClassFeeSummary (admin-only, arbitrary classId).

exports.getMyClassFeeSummary = asyncHandler(async (req, res) => {
  const { academicYear, academicSession } = req.query;

  if (!academicYear && !academicSession) {
    throw new ApiError(400, "academicSession (or academicYear) is required");
  }

  const assignment = await TeacherAssignment.findOne({
    teacher: req.user._id,
    isClassTeacher: true,
    status: "ACTIVE",
  });

  if (!assignment) {
    throw new ApiError(404, "No class assigned to you yet");
  }

  const filter = { class: assignment.class };
  if (academicSession) filter.academicSession = academicSession;
  else filter.academicYear = academicYear;
  if (assignment.section) filter.section = assignment.section;

  const records = await StudentFee.find(filter)
    .populate({
      path: "student",
      select: "rollNumber user",
      populate: {
        path: "user",
        select: "name email",
      },
    })
    .select("student totalAmount totalPaid totalDue status")
    .sort({ totalDue: -1 });

  return res.json(
    new ApiResponse(
      200,
      records,
      "Class fee summary fetched successfully",
    ),
  );
});
