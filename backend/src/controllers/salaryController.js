const SalaryStructure = require("../models/SalaryStructure");
const MonthlySalary = require("../models/MonthlySalary");
const TeacherAttendance = require("../models/TeacherAttendance");
const User = require("../models/User");
const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");
const {
  getWeekendDayIndexes,
  getHolidayDateSet,
  countWorkingDaysInRange,
  countLeaveDaysInRange,
} = require("../utils/attendanceHelpers");

// ================= SET / UPDATE SALARY STRUCTURE =================
// Access: SUPER_ADMIN, ADMIN, PRINCIPAL
// Purani structure ko close karke nayi banayenge (history preserve)

exports.setSalaryStructure = asyncHandler(async (req, res) => {
  const { teacherId, basicSalary, joiningDate, effectiveFrom } = req.body;

  if (!teacherId || !basicSalary || !joiningDate) {
    return res.status(400).json(
      new ApiResponse(400, null, "teacherId, basicSalary and joiningDate are required"),
    );
  }

  const teacher = await User.findOne({ _id: teacherId, role: "TEACHER" });

  if (!teacher) {
    return res.status(404).json(new ApiResponse(404, null, "Teacher not found"));
  }

  if (Number(basicSalary) <= 0) {
    return res.status(400).json(new ApiResponse(400, null, "basicSalary must be greater than 0"));
  }

  const startDate = effectiveFrom ? new Date(effectiveFrom) : new Date();

  // purani active structure ko close karo
  await SalaryStructure.updateMany(
    { teacher: teacherId, effectiveTo: null },
    { $set: { effectiveTo: startDate } }
  );

  const newStructure = await SalaryStructure.create({
    teacher: teacherId,
    basicSalary,
    joiningDate,
    effectiveFrom: startDate,
    effectiveTo: null,
    createdBy: req.user._id,
  });

  res.status(201).json(new ApiResponse(201, newStructure, "Salary structure updated successfully"));
});

// ================= GET CURRENT SALARY STRUCTURE =================

exports.getCurrentSalaryStructure = asyncHandler(async (req, res) => {
  const { teacherId } = req.params;

  const structure = await SalaryStructure.findOne({ teacher: teacherId, effectiveTo: null });

  if (!structure) {
    return res.status(404).json(new ApiResponse(404, null, "No active salary structure found"));
  }

  res.json(new ApiResponse(200, structure, "Salary structure fetched successfully"));
});

// ================= GENERATE MONTHLY SALARY (calculation core) =================
// Access: SUPER_ADMIN, ADMIN, PRINCIPAL

exports.generateMonthlySalary = asyncHandler(async (req, res) => {
  const { teacherId, month, year } = req.body;

  if (!teacherId || !month || !year) {
    return res.status(400).json(new ApiResponse(400, null, "teacherId, month and year are required"));
  }

  if (Number(month) < 1 || Number(month) > 12) {
    return res.status(400).json(new ApiResponse(400, null, "month must be between 1 and 12"));
  }

  const teacher = await User.findOne({ _id: teacherId, role: "TEACHER" });
  if (!teacher) {
    return res.status(404).json(new ApiResponse(404, null, "Teacher not found"));
  }

  const structure = await SalaryStructure.findOne({ teacher: teacherId, effectiveTo: null });
  if (!structure) {
    return res.status(400).json(new ApiResponse(400, null, "No salary structure set for this teacher"));
  }

  // FIX: regenerating used to silently overwrite an already-finalized
  // record (resetting dueAmount/status and discarding how much of the
  // netSalary was already paid) — that's what the existingPaidAmount/
  // dueAmount recompute below actually fixes: paidAmount and the real
  // payments[] array are NEVER touched here, regardless of status.
  // A hard block on regenerating a PAID payroll was added on top of
  // that, but it became its own bug: if a teacher's attendance for the
  // month is corrected AFTER the payroll was fully paid (e.g. a wrongly
  // marked day, or a holiday/weekend that should never have counted —
  // see attendanceHelpers.js fixes), there was no way to re-run the
  // calculation at all. Recomputing is always safe — paidAmount is
  // preserved either way, and if the corrected calculation now owes
  // more, status correctly drops back to PARTIAL (see below).
  const existing = await MonthlySalary.findOne({ teacher: teacherId, month, year });

  const totalDaysInMonth = new Date(year, month, 0).getDate();
  // FIX: these used to be LOCAL-midnight instants (`new Date(year,
  // month-1, 1)`), which on this IST server don't land on the same UTC
  // calendar day that toDateKey()/holiday matching uses — the whole
  // working-day count silently drifted by a day. Date.UTC keeps this
  // aligned with everything else in the holiday/attendance pipeline.
  const monthStart = new Date(Date.UTC(year, month - 1, 1));
  const monthEnd = new Date(Date.UTC(year, month - 1, totalDaysInMonth, 23, 59, 59, 999));

  // Same helper attendance reports use, so "how many holidays/weekend
  // days are in this range" is computed identically everywhere instead
  // of salary using its own separate (and previously multi-day-blind)
  // count.
  const weekendDayIndexes = await getWeekendDayIndexes();
  const holidayDateSet = await getHolidayDateSet(monthStart, monthEnd);
  const workingDays = countWorkingDaysInRange(monthStart, monthEnd, holidayDateSet, weekendDayIndexes);
  const holidayDays = holidayDateSet.size;
  const weekendDays = totalDaysInMonth - workingDays - holidayDays;

  if (workingDays <= 0) {
    return res.status(400).json(
      new ApiResponse(400, null, "No working days this month after excluding weekends/holidays"),
    );
  }

  // Attendance records
  const attendanceRecords = await TeacherAttendance.find({
    teacher: teacherId,
    date: { $gte: monthStart, $lte: monthEnd },
  });

  const presentDays = attendanceRecords.filter((a) => a.status === "PRESENT").length;
  const absentDays = attendanceRecords.filter((a) => a.status === "ABSENT").length;
  const halfDays = attendanceRecords.filter((a) => a.status === "HALF_DAY").length;

  // Approved leaves (paid/unpaid) is month ke
  const LeaveRequest = require("../models/LeaveRequest");
  const approvedLeaves = await LeaveRequest.find({
    teacher: teacherId,
    status: "APPROVED",
    fromDate: { $lte: monthEnd },
    toDate: { $gte: monthStart },
  });

  let paidLeaveDays = 0;
  let unpaidLeaveDays = 0;

  approvedLeaves.forEach((leave) => {
    // Overlap ke din count karo is month ke andar — sirf actual working
    // days (weekend/holiday jo leave span ke andar aaye wo paid na unpaid,
    // koi bhi leave count mein nahi aate, taaki workingDays denominator se
    // match rahe aur ek weekend/holiday se sata hua leave na toh extra pay
    // kare na extra LOP maare).
    const workingLeaveDays = countLeaveDaysInRange(
      leave.fromDate,
      leave.toDate,
      monthStart,
      monthEnd,
      holidayDateSet,
      weekendDayIndexes,
    );
    const days = leave.isHalfDay ? Math.min(workingLeaveDays, 0.5) : workingLeaveDays;

    if (leave.leaveType === "PAID") paidLeaveDays += days;
    else unpaidLeaveDays += days;
  });

  // Paid days = Present + Half(0.5 each) + Paid Leave
  const paidDayUnits = presentDays + halfDays * 0.5 + paidLeaveDays;

  const perDaySalary = structure.basicSalary / workingDays;
  const calculatedSalary = Math.round(perDaySalary * paidDayUnits);

  const existingPaidAmount = existing?.paidAmount || 0;
  const totalDeductions = existing?.totalDeductions || 0;
  const totalBonus = existing?.totalBonus || 0;
  const netSalary = calculatedSalary - totalDeductions + totalBonus;
  const dueAmount = netSalary - existingPaidAmount;

  const salaryRecord = await MonthlySalary.findOneAndUpdate(
    { teacher: teacherId, month, year },
    {
      teacher: teacherId,
      month,
      year,
      basicSalary: structure.basicSalary,
      workingDays,
      presentDays,
      absentDays,
      leaveDays: paidLeaveDays + unpaidLeaveDays,
      halfDays,
      paidLeaveDays,
      unpaidLeaveDays,
      holidayDays,
      weekendDays,
      calculatedSalary,
      totalDeductions,
      totalBonus,
      netSalary,
      dueAmount,
      // FIX: dueAmount <= 0 alone isn't "PAID" — a teacher with zero
      // presence this month legitimately has netSalary 0 (and thus
      // dueAmount 0) without a single rupee ever being paid. "PAID"
      // should only mean a real payment covered what was owed.
      status: existingPaidAmount > 0 && dueAmount <= 0 ? "PAID" : existingPaidAmount > 0 ? "PARTIAL" : "PENDING",
      generatedBy: req.user._id,
    },
    { new: true, upsert: true }
  );

  res.json(
    new ApiResponse(
      200,
      { ...salaryRecord.toObject(), totalDaysInMonth, weekendDays },
      "Monthly salary generated successfully",
    ),
  );
});
// ================= ADD PAYMENT (installment) =================
// Access: SUPER_ADMIN, ADMIN, PRINCIPAL

exports.addPayment = asyncHandler(async (req, res) => {
  const { id } = req.params; // MonthlySalary id
  const { amount, note } = req.body;

  const salary = await MonthlySalary.findById(id);
  if (!salary) {
    return res.status(404).json(new ApiResponse(404, null, "Salary record not found"));
  }

  if (amount <= 0) {
    return res.status(400).json(new ApiResponse(400, null, "Payment amount must be greater than 0"));
  }

  // FIX: was comparing against calculatedSalary (the pre-adjustment
  // base figure) instead of netSalary (calculatedSalary adjusted by
  // any deductions/bonuses) — once adjustments existed, this let an
  // admin overpay past the real due amount or blocked a legitimate
  // payment that only looked "too large" against the wrong baseline.
  const remainingDue = salary.netSalary - salary.paidAmount;
  if (amount > remainingDue) {
    return res.status(400).json(
      new ApiResponse(400, null, `Payment exceeds due amount (₹${remainingDue} remaining)`)
    );
  }

  salary.payments.push({ amount, note, paidBy: req.user._id });
  salary.paidAmount += amount;
  salary.dueAmount = salary.netSalary - salary.paidAmount;

  salary.status =
    salary.dueAmount <= 0 ? "PAID" : salary.paidAmount > 0 ? "PARTIAL" : "PENDING";

  await salary.save();

  res.json(new ApiResponse(200, salary, "Payment recorded successfully"));
});

// ================= GET SALARY HISTORY (staff view) =================

exports.getTeacherSalaryHistory = asyncHandler(async (req, res) => {
  const { teacherId } = req.params;

  const records = await MonthlySalary.find({ teacher: teacherId }).sort({ year: -1, month: -1 });

  res.json(new ApiResponse(200, records, "Salary history fetched successfully"));
});

// ================= GET MY SALARY (Teacher self) =================

exports.getMySalary = asyncHandler(async (req, res) => {
  const records = await MonthlySalary.find({ teacher: req.user._id }).sort({ year: -1, month: -1 });

  res.json(new ApiResponse(200, records, "Salary fetched successfully"));
});