const Holiday = require("../models/Holiday");
const School = require("../models/School");
const AcademicSession = require("../models/AcademicSession");
const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");
const { findHolidayOnDate } = require("../utils/attendanceHelpers");

const VALID_TYPES = ["NATIONAL", "SCHOOL", "FESTIVAL", "OTHER"];

// Two holiday ranges [aStart,aEnd] and [bStart,bEnd] overlap iff
// aStart <= bEnd AND bStart <= aEnd.
function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart <= bEnd && bStart <= aEnd;
}

// ================= ADD HOLIDAY =================
// Access: SUPER_ADMIN, ADMIN, PRINCIPAL

exports.addHoliday = asyncHandler(async (req, res) => {
  const { title, date, endDate, type, description, academicSession } = req.body;

  if (!title?.trim() || !date) {
    return res.status(400).json(new ApiResponse(400, null, "title and date are required"));
  }

  if (type && !VALID_TYPES.includes(type)) {
    return res.status(400).json(
      new ApiResponse(400, null, `Invalid type. Allowed: ${VALID_TYPES.join(", ")}`),
    );
  }

  const startDate = new Date(date);
  const resolvedEndDate = endDate ? new Date(endDate) : null;

  if (resolvedEndDate && resolvedEndDate < startDate) {
    return res.status(400).json(new ApiResponse(400, null, "endDate cannot be before date"));
  }

  // Single-tenant app — the one School is attached automatically.
  const school = await School.findOne();

  let resolvedSession = null;

  if (academicSession) {
    resolvedSession = await AcademicSession.findById(academicSession);
    if (!resolvedSession) {
      return res.status(404).json(new ApiResponse(404, null, "Academic session not found"));
    }
  } else if (school) {
    // Default to the currently-active session, if any — not required,
    // so a holiday can still be created before any session exists.
    resolvedSession = await AcademicSession.findOne({ school: school._id, isActive: true });
  }

  // Overlap check — two holidays for the same school can't cover the
  // same day, even if one or both are multi-day ranges (a plain unique
  // index on {school, date} alone can't express that).
  const effectiveEnd = resolvedEndDate || startDate;

  const candidates = await Holiday.find({ school: school?._id || null, isActive: { $ne: false } });
  const conflict = candidates.find((h) =>
    rangesOverlap(startDate, effectiveEnd, new Date(h.date), h.endDate ? new Date(h.endDate) : new Date(h.date)),
  );

  if (conflict) {
    return res.status(400).json(
      new ApiResponse(400, null, `This date range overlaps an existing holiday: "${conflict.title}"`),
    );
  }

  const holiday = await Holiday.create({
    school: school?._id || null,
    academicSession: resolvedSession?._id || null,
    title: title.trim(),
    date: startDate,
    endDate: resolvedEndDate,
    type: type || "SCHOOL",
    description: description?.trim() || "",
    createdBy: req.user._id,
  });

  res.status(201).json(new ApiResponse(201, holiday, "Holiday added successfully"));
});

// ================= GET HOLIDAYS BY YEAR =================

exports.getHolidaysByYear = asyncHandler(async (req, res) => {
  const { year } = req.params;
  const { academicSession, includeInactive } = req.query;

  const start = new Date(`${year}-01-01`);
  const end = new Date(`${year}-12-31T23:59:59`);

  // A multi-day holiday that starts before Jan 1 but runs into this
  // year (or starts within the year but ends after Dec 31) should
  // still show up — filtering on `date` alone would miss it.
  const filter = {
    date: { $lte: end },
    $or: [{ endDate: { $gte: start } }, { endDate: null, date: { $gte: start } }],
  };

  if (!includeInactive) filter.isActive = { $ne: false };
  if (academicSession) filter.academicSession = academicSession;

  const holidays = await Holiday.find(filter)
    .populate("academicSession", "code name displayName")
    .sort({ date: 1 });

  res.json(new ApiResponse(200, holidays, "Holidays fetched successfully"));
});

// ================= CHECK A SPECIFIC DATE =================
// Used by attendance-marking screens to show "Holiday — attendance
// not required" before the admin/teacher even tries to submit.

exports.checkHolidayOnDate = asyncHandler(async (req, res) => {
  const { date } = req.query;

  if (!date) {
    return res.status(400).json(new ApiResponse(400, null, "date query param is required"));
  }

  const holiday = await findHolidayOnDate(new Date(date));

  res.json(
    new ApiResponse(200, { isHoliday: !!holiday, holiday: holiday || null }, "Checked successfully"),
  );
});

// ================= UPDATE HOLIDAY =================
// Access: SUPER_ADMIN, ADMIN, PRINCIPAL

exports.updateHoliday = asyncHandler(async (req, res) => {
  const holiday = await Holiday.findById(req.params.id);
  if (!holiday) {
    return res.status(404).json(new ApiResponse(404, null, "Holiday not found"));
  }

  const { title, date, endDate, type, description, isActive } = req.body;

  if (type && !VALID_TYPES.includes(type)) {
    return res.status(400).json(
      new ApiResponse(400, null, `Invalid type. Allowed: ${VALID_TYPES.join(", ")}`),
    );
  }

  if (title !== undefined) holiday.title = title.trim();
  if (date !== undefined) holiday.date = new Date(date);
  if (endDate !== undefined) holiday.endDate = endDate ? new Date(endDate) : null;
  if (type !== undefined) holiday.type = type;
  if (description !== undefined) holiday.description = description.trim();
  if (isActive !== undefined) holiday.isActive = Boolean(isActive);

  if (holiday.endDate && holiday.endDate < holiday.date) {
    return res.status(400).json(new ApiResponse(400, null, "endDate cannot be before date"));
  }

  await holiday.save();

  res.json(new ApiResponse(200, holiday, "Holiday updated successfully"));
});

// ================= DELETE HOLIDAY =================
// Access: SUPER_ADMIN, ADMIN, PRINCIPAL

exports.deleteHoliday = asyncHandler(async (req, res) => {
  const holiday = await Holiday.findById(req.params.id);
  if (!holiday) {
    return res.status(404).json(new ApiResponse(404, null, "Holiday not found"));
  }

  await holiday.deleteOne();

  res.json(new ApiResponse(200, null, "Holiday deleted successfully"));
});
