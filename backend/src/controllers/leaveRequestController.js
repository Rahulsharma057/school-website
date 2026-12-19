const LeaveRequest = require("../models/LeaveRequest");
const LeaveQuota = require("../models/LeaveQuota");
const TeacherAttendance = require("../models/TeacherAttendance");
const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");
const {
  findHolidayOnDate,
  getWeekendDayIndexes,
  getHolidayDateSet,
  countLeaveDaysInRange,
} = require("../utils/attendanceHelpers");
const normalizeDate = require("../utils/normalizeDate");

// ================= APPLY LEAVE (Teacher) =================
// Access: TEACHER

exports.applyLeave = asyncHandler(async (req, res) => {
  const { fromDate, toDate, reason, isHalfDay } = req.body;

  // Half day only makes sense for a single calendar day — otherwise
  // "half day" across a multi-day range is ambiguous (half of which day?).
  if (isHalfDay && normalizeDate(fromDate).getTime() !== normalizeDate(toDate).getTime()) {
    return res.status(400).json(
      new ApiResponse(400, null, "Half day leave must have the same From Date and To Date"),
    );
  }

  const leave = await LeaveRequest.create({
    teacher: req.user._id,
    fromDate,
    toDate,
    reason,
    isHalfDay: Boolean(isHalfDay),
  });

  res.status(201).json(new ApiResponse(201, leave, "Leave request submitted"));
});

// ================= MY LEAVE REQUESTS (Teacher) =================

exports.getMyLeaveRequests = asyncHandler(async (req, res) => {
  const leaves = await LeaveRequest.find({ teacher: req.user._id }).sort({ createdAt: -1 });
  res.json(new ApiResponse(200, leaves, "Leave requests fetched"));
});

// ================= ALL PENDING/ALL LEAVE REQUESTS (Admin) =================
// Access: SUPER_ADMIN, ADMIN, PRINCIPAL

exports.getAllLeaveRequests = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const query = status ? { status } : {};

  const leaves = await LeaveRequest.find(query)
    .populate("teacher", "name email")
    .sort({ createdAt: -1 });

  res.json(new ApiResponse(200, leaves, "Leave requests fetched"));
});

// ================= APPROVE / REJECT LEAVE =================
// Access: SUPER_ADMIN, ADMIN, PRINCIPAL
// Body: { status: "APPROVED"/"REJECTED", leaveType: "PAID"/"UNPAID" (only if approved), reviewNote }

exports.reviewLeaveRequest = asyncHandler(async (req, res) => {
  const { status, leaveType, reviewNote } = req.body;
  const leave = await LeaveRequest.findById(req.params.id);

  if (!leave) {
    return res.status(404).json(new ApiResponse(404, null, "Leave request not found"));
  }

  if (leave.status !== "PENDING") {
    return res.status(400).json(new ApiResponse(400, null, "This request is already reviewed"));
  }

  if (status === "APPROVED" && !leaveType) {
    return res.status(400).json(new ApiResponse(400, null, "Specify leaveType (PAID/UNPAID) when approving"));
  }

  leave.status = status;
  leave.leaveType = status === "APPROVED" ? leaveType : null;
  leave.reviewedBy = req.user._id;
  leave.reviewNote = reviewNote || "";
  await leave.save();

  // agar PAID approve hui, quota mein count badhao — sirf actual working
  // days (weekend/holiday jo leave span ke andar aaye wo count nahi hote,
  // taaki ek weekend se sata hua leave quota zyada na khaye).
  if (status === "APPROVED" && leaveType === "PAID") {
    const year = new Date(leave.fromDate).getFullYear();

    const weekendDayIndexes = await getWeekendDayIndexes();
    const holidayDateSet = await getHolidayDateSet(leave.fromDate, leave.toDate);
    const workingLeaveDays = countLeaveDaysInRange(
      leave.fromDate,
      leave.toDate,
      leave.fromDate,
      leave.toDate,
      holidayDateSet,
      weekendDayIndexes,
    );
    const days = leave.isHalfDay ? Math.min(workingLeaveDays, 0.5) : workingLeaveDays;

    if (days > 0) {
      await LeaveQuota.findOneAndUpdate(
        { teacher: leave.teacher, year },
        { $inc: { usedPaidLeaves: days } },
        { upsert: true, setDefaultsOnInsert: { totalPaidLeaves: 12 } }
      );
    }
  }

  // FIX: approving a leave used to only touch LeaveQuota — the teacher's
  // own attendance calendar (TeacherAttendance) never reflected the leave
  // at all, so an approved leave looked identical to an unmarked day there,
  // even though salary calc already reads LeaveRequest directly and gets
  // paid/unpaid right. Mark every day in the range as LEAVE so the
  // attendance view agrees with what was actually approved. Holidays are
  // skipped — same rule markTeacherAttendance already enforces, a holiday
  // never gets an explicit attendance entry.
  if (status === "APPROVED") {
    const from = normalizeDate(leave.fromDate);
    const to = normalizeDate(leave.toDate);
    const bulkOps = [];

    for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) {
      const day = normalizeDate(d);
      const holiday = await findHolidayOnDate(day);
      if (holiday) continue;

      bulkOps.push({
        updateOne: {
          filter: { teacher: leave.teacher, date: day },
          update: { $set: { status: "LEAVE", markedBy: req.user._id, date: day } },
          upsert: true,
        },
      });
    }

    if (bulkOps.length) await TeacherAttendance.bulkWrite(bulkOps);
  }

  res.json(new ApiResponse(200, leave, "Leave request reviewed successfully"));
});