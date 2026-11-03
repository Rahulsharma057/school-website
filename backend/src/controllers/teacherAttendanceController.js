const TeacherAttendance = require("../models/TeacherAttendance");
const User = require("../models/User");
const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");
const {
  toDateKey,
  getWeekendDayIndexes,
  getHolidayDateMap,
  findHolidayOnDate,
} = require("../utils/attendanceHelpers");
// FIX: this used to be a separate local implementation (zeroing time in
// the server's LOCAL timezone) rather than the shared utils/normalizeDate
// — on a non-UTC server that shifted the stored date onto the wrong UTC
// day, which is exactly what made holiday-date matching against
// Holiday.date silently fail. Now uses the same (now UTC-based) helper
// attendanceController.js already does, so both agree.
const normalizeDate = require("../utils/normalizeDate");

// ================= MARK TEACHER ATTENDANCE (bulk, for a date) =================
// Access: SUPER_ADMIN, ADMIN, PRINCIPAL
// Body: { date, records: [{ teacher, status }] }

exports.markTeacherAttendance = asyncHandler(async (req, res) => {
  const { date, records } = req.body;

  if (!date || !Array.isArray(records) || !records.length) {
    return res.status(400).json(new ApiResponse(400, null, "date and records are required"));
  }

  const normalizedDate = normalizeDate(date);

  // FIX: a holiday date could previously be bulk-marked PRESENT/ABSENT
  // like any other day, which both contradicts "a holiday is never an
  // absence" and risks silently paying/deducting for a day that should
  // never have an explicit entry. Unmarked holiday days are already
  // correctly excluded from workingDays in the salary calculation;
  // they're now also reported as HOLIDAY instead of auto-PRESENT below.
  const holiday = await findHolidayOnDate(normalizedDate);
  if (holiday) {
    return res.status(400).json(
      new ApiResponse(
        400,
        null,
        `${normalizedDate.toDateString()} is a holiday (${holiday.title}) — attendance is not required`,
      ),
    );
  }

  // FIX: same gap as attendanceController's markAttendance — only the
  // holiday was blocked, so a configured weekend day (which can be more
  // than Sunday, see School.weekendDays) could still be bulk-marked
  // PRESENT/ABSENT, counting it in presentDays/absentDays even though
  // salary generation already excludes that day from workingDays.
  const weekendDayIndexes = await getWeekendDayIndexes();
  if (weekendDayIndexes.has(normalizedDate.getDay())) {
    return res.status(400).json(
      new ApiResponse(400, null, `${normalizedDate.toDateString()} is a weekly off day — attendance is not required`),
    );
  }

  const teacherIds = records.map((r) => r.teacher);
  const validTeachers = await User.find({ _id: { $in: teacherIds }, role: "TEACHER" }).select("_id");
  const validTeacherIds = new Set(validTeachers.map((t) => String(t._id)));

  const invalidIds = teacherIds.filter((id) => !validTeacherIds.has(String(id)));
  if (invalidIds.length) {
    return res.status(400).json(
      new ApiResponse(400, null, `Invalid or non-teacher staff id(s): ${invalidIds.join(", ")}`),
    );
  }

  const bulkOps = records.map((r) => ({
    updateOne: {
      filter: { teacher: r.teacher, date: normalizedDate },
      update: {
        $set: { status: r.status, markedBy: req.user._id, date: normalizedDate },
      },
      upsert: true, // pehli baar create, dobara update
    },
  }));

  await TeacherAttendance.bulkWrite(bulkOps);

  res.json(new ApiResponse(200, null, "Teacher attendance marked successfully"));
});

// ================= GET TEACHER ATTENDANCE (month-wise, for salary calc + view) =================
// Access: SUPER_ADMIN, ADMIN, PRINCIPAL, or TEACHER (apni khud ki)


// ================= GET TEACHER ATTENDANCE (single date, for the bulk mark screen) =================
// Access: SUPER_ADMIN, ADMIN, PRINCIPAL, ACCOUNTANT
//
// The bulk "mark all teachers for this date" screen used to always
// default every teacher to PRESENT and never show whether the date was
// already marked — so navigating back to a past date silently lost
// whatever HALF_DAY/LEAVE/ABSENT had actually been recorded (and could
// overwrite it with PRESENT if saved again), and a holiday/weekend date
// had no visual indication before the save attempt failed server-side.
// This single call gives the frontend everything it needs to fix both:
// the real per-teacher status already on file for this date, and
// whether the date itself is a holiday or weekly-off day at all.
exports.getTeacherAttendanceForDate = asyncHandler(async (req, res) => {
  const { date } = req.query;

  if (!date) {
    return res.status(400).json(new ApiResponse(400, null, "date is required"));
  }

  const normalizedDate = normalizeDate(date);

  const [holiday, weekendDayIndexes, records] = await Promise.all([
    findHolidayOnDate(normalizedDate),
    getWeekendDayIndexes(),
    TeacherAttendance.find({ date: normalizedDate }).select("teacher status"),
  ]);

  res.json(
    new ApiResponse(
      200,
      {
        date: normalizedDate,
        isHoliday: Boolean(holiday),
        holidayTitle: holiday?.title || null,
        isWeekend: weekendDayIndexes.has(normalizedDate.getDay()),
        records: records.map((r) => ({ teacher: String(r.teacher), status: r.status })),
      },
      "Teacher attendance for date fetched successfully",
    ),
  );
});

exports.getTeacherAttendanceByMonth = asyncHandler(async (req, res) => {
  const { teacherId, month, year } = req.query;
  const targetTeacher = req.user.role === "TEACHER" ? req.user._id : teacherId;

  // FIX: `new Date(year, month-1, 1)` builds a LOCAL-midnight instant.
  // On this server (IST, UTC+5:30) that's NOT the same UTC day as the
  // one toDateKey()/Holiday matching uses, so the day-iteration loop
  // below silently drifted by a day relative to holidayDateMap's keys.
  // Date.UTC keeps this boundary on the same UTC day everywhere else
  // in this feature already assumes.
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

  const records = await TeacherAttendance.find({
    teacher: targetTeacher,
    date: { $gte: start, $lte: end },
  }).sort({ date: 1 });

  const recordedDateKeys = new Set(records.map((r) => toDateKey(r.date)));

  // FIX: unmarked Sunday/Holiday days used to be auto-filled as status
  // "PRESENT" (which also meant a holiday landing on an unmarked day
  // silently counted toward presentDays wherever this list was
  // consumed). They're now reported as their own HOLIDAY/WEEKEND
  // status — never stored, just synthesized for display — so a
  // caller can't mistake a day nobody worked for a day someone did.
  const weekendDayIndexes = await getWeekendDayIndexes();
  const holidayDateMap = await getHolidayDateMap(start, end);

  const fullRecords = records.map((r) => r.toObject());

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const key = toDateKey(d);
    if (recordedDateKeys.has(key)) continue;

    const holiday = holidayDateMap.get(key);
    if (holiday) {
      fullRecords.push({ teacher: targetTeacher, date: new Date(d), status: "HOLIDAY", holidayTitle: holiday.title, markedBy: null, auto: true });
    } else if (weekendDayIndexes.has(d.getDay())) {
      fullRecords.push({ teacher: targetTeacher, date: new Date(d), status: "WEEKEND", markedBy: null, auto: true });
    }
  }

  fullRecords.sort((a, b) => new Date(a.date) - new Date(b.date));

  res.json(new ApiResponse(200, fullRecords, "Attendance fetched successfully"));
});
