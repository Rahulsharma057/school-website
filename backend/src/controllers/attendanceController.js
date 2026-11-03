const Attendance = require("../models/Attendance");
const TeacherAssignment = require("../models/TeacherAssignment");
const StudentProfile = require("../models/StudentProfile");
const Class = require("../models/Class");
const AcademicSession = require("../models/AcademicSession");
const StudentEnrollment = require("../models/StudentEnrollment");
const normalizeDate = require("../utils/normalizeDate");
const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");
const {
  toDateKey,
  getWeekendDayIndexes,
  getHolidayDateMap,
  findHolidayOnDate,
} = require("../utils/attendanceHelpers");
// helper — check karo ye teacher is class(+section) ke liye authorized
// hai ya nahi. sectionId is optional on purpose: callers that only know
// the class (e.g. the IDOR check in getStudentAttendance) still work,
// but a caller that DOES know the section should always pass it —
// otherwise a teacher assigned to ONLY Section A would be authorized
// for Section B's attendance too, since the class matched regardless.
const isTeacherAssignedToClass = async (teacherId, classId, sectionId = null) => {
  const query = {
    teacher: teacherId,
    class: classId,
    status: "ACTIVE",
  };
  if (sectionId) query.section = sectionId;

  const assignment = await TeacherAssignment.findOne(query);
  return !!assignment;
};

// ================= MARK ATTENDANCE =================
// Access: TEACHER only
// Body: { classId, date, records: [{ student, status }] }

exports.markAttendance = asyncHandler(async (req, res) => {
  const { classId, date, records, section: sectionId } = req.body;

  // Step A: resolve the class + validate the section requirement FIRST,
  // before authorization — otherwise a client sending a bogus/mismatched
  // section for a class that doesn't need one (or omitting it for one
  // that does) would get misreported as "You are not assigned to this
  // class" (403) when the real problem is the section value itself (400).
  const classDoc = await Class.findById(classId).select("school hasSections");

  if (classDoc?.hasSections && !sectionId) {
    return res.status(400).json(
      new ApiResponse(400, null, "section is required — this class has sections enabled"),
    );
  }
  if (!classDoc?.hasSections && sectionId) {
    return res.status(400).json(
      new ApiResponse(400, null, "This class does not have sections enabled; section must not be provided"),
    );
  }

  // Step B: authorization — ye teacher isi class(+section) ka authorized hai?
  const isAuthorized = await isTeacherAssignedToClass(req.user._id, classId, sectionId || null);
  if (!isAuthorized) {
    return res.status(403).json(
      new ApiResponse(403, null, "You are not assigned to this class")
    );
  }

  const normalizedDate = normalizeDate(date);

  // Step C: holiday check — don't let Present/Absent be marked for a
  // day that's officially a holiday. Unmarked holiday days are
  // reported as "Holiday" automatically (see getClassAttendanceReport)
  // rather than needing an explicit entry at all.
  const holiday = await findHolidayOnDate(normalizedDate);
  if (holiday) {
    return res.status(400).json(
      new ApiResponse(400, null, `${normalizedDate.toDateString()} is a holiday (${holiday.title}) — attendance is not required`),
    );
  }

  // FIX: only the holiday was blocked here — a configured weekend day
  // (School.weekendDays, which can be more than just Sunday) could still
  // be explicitly marked PRESENT/ABSENT. That record would then get
  // counted in a report's numerator even though salary/report math
  // already excludes that same day from the workingDays denominator
  // (see attendanceHelpers.js's getWeekendDayIndexes), silently
  // mismatching the two.
  const weekendDayIndexes = await getWeekendDayIndexes();
  if (weekendDayIndexes.has(normalizedDate.getDay())) {
    return res.status(400).json(
      new ApiResponse(400, null, `${normalizedDate.toDateString()} is a weekly off day — attendance is not required`),
    );
  }

  // Step D: duplicate check — is din (is section) ki attendance pehle se hai?
  const existing = await Attendance.findOne({ class: classId, section: sectionId || null, date: normalizedDate });
  if (existing) {
    return res.status(400).json(
      new ApiResponse(400, null, "Attendance already marked for this date. Use update instead.")
    );
  }
  const activeSession = classDoc?.school
    ? await AcademicSession.findOne({ school: classDoc.school, isActive: true })
    : null;

  const studentIds = records.map((r) => r.student);
  const enrollments = activeSession
    ? await StudentEnrollment.find({
        student: { $in: studentIds },
        academicSession: activeSession._id,
        class: classId,
        status: "ACTIVE",
      }).select("student")
    : [];

  const enrollmentByStudent = new Map(enrollments.map((e) => [String(e.student), e._id]));

  const enrichedRecords = records.map((r) => ({
    ...r,
    enrollment: enrollmentByStudent.get(String(r.student)) || null,
  }));

  // Step E: create
  const attendance = await Attendance.create({
    class: classId,
    section: sectionId || null,
    school: classDoc?.school || null,
    academicSession: activeSession?._id || null,
    date: normalizedDate,
    markedBy: req.user._id,
    records: enrichedRecords,
  });

  res.status(201).json(new ApiResponse(201, attendance, "Attendance marked successfully"));
});

// ================= UPDATE ATTENDANCE (same din dobara edit) =================
// FIX: Access badla gaya — pehle sirf TEACHER allowed tha (route file me
// allowRoles("TEACHER")), jo galti se stated requirement ke ulta tha
// ("teacher sirf mark kare, edit sirf Admin/Principal kare"). Ab route
// level pe TEACHER hataya gaya hai — is function ka logic khud nahi
// badla, sirf permission route file me change hui hai (neeche dekho).

exports.updateAttendance = asyncHandler(async (req, res) => {
  const { classId, date, records, section: sectionId } = req.body;

  const normalizedDate = normalizeDate(date);

  const attendance = await Attendance.findOne({ class: classId, section: sectionId || null, date: normalizedDate });
  if (!attendance) {
    return res.status(404).json(
      new ApiResponse(404, null, "No attendance found for this date")
    );
  }

  // Re-resolve enrollment per record, same as markAttendance — keeps
  // an edited record just as correctly tied to the student's actual
  // enrollment as a freshly-marked one.
  const activeSession = attendance.academicSession
    ? await AcademicSession.findById(attendance.academicSession)
    : null;

  const studentIds = records.map((r) => r.student);
  const enrollments = activeSession
    ? await StudentEnrollment.find({
        student: { $in: studentIds },
        academicSession: activeSession._id,
        class: classId,
        status: "ACTIVE",
      }).select("student")
    : [];

  const enrollmentByStudent = new Map(enrollments.map((e) => [String(e.student), e._id]));

  attendance.records = records.map((r) => ({
    ...r,
    enrollment: enrollmentByStudent.get(String(r.student)) || null,
  }));
  attendance.markedBy = req.user._id; // NOTE: consider renaming to lastEditedBy / adding a separate field if you want to keep "who originally marked it" visible after an admin edit — currently this overwrites it.
  await attendance.save();

  res.json(new ApiResponse(200, attendance, "Attendance updated successfully"));
});

// ================= GET CLASS ATTENDANCE (specific date) =================
// Access: TEACHER (apni class), PRINCIPAL/ADMIN (koi bhi)

exports.getClassAttendance = asyncHandler(async (req, res) => {
  const { classId, date, section: sectionId } = req.query;

  // agar Teacher hai, to authorization check
  if (req.user.role === "TEACHER") {
    const isAuthorized = await isTeacherAssignedToClass(req.user._id, classId, sectionId || null);
    if (!isAuthorized) {
      return res.status(403).json(
        new ApiResponse(403, null, "You are not assigned to this class")
      );
    }
  }

  const normalizedDate = normalizeDate(date);

  const attendance = await Attendance.findOne({ class: classId, section: sectionId || null, date: normalizedDate })
    .populate("records.student", "name email")
    .populate("class", "className")
    .populate("section", "name");

  if (!attendance) {
    return res.status(404).json(
      new ApiResponse(404, null, "No attendance record found for this date")
    );
  }

  res.json(new ApiResponse(200, attendance, "Attendance fetched successfully"));
});

// ================= CLASS ATTENDANCE REPORT (date range, % per student) =================
// FIX: NEW — getClassAttendance only ever looked at one date. This is
// the "did we actually mark every day this month, and what's each
// student's attendance %" report — one call, every active student in
// the class, tallied across every Attendance doc in the date range.
// Access: TEACHER (own assigned class), SUPER_ADMIN, ADMIN, PRINCIPAL

exports.getClassAttendanceReport = asyncHandler(async (req, res) => {
  const { classId, from, to, section: sectionId } = req.query;

  if (!classId || !from || !to) {
    return res.status(400).json(
      new ApiResponse(400, null, "classId, from, and to are required")
    );
  }

  if (req.user.role === "TEACHER") {
    const isAuthorized = await isTeacherAssignedToClass(req.user._id, classId, sectionId || null);
    if (!isAuthorized) {
      return res.status(403).json(
        new ApiResponse(403, null, "You are not assigned to this class")
      );
    }
  }

  const fromDate = normalizeDate(from);
  const toDate = new Date(to);
  toDate.setHours(23, 59, 59, 999);

  // FIX: without scoping by section, a class with multiple sections had
  // its students AND its Attendance docs all pooled together here — the
  // attendanceByDate map below would then have one section's doc for a
  // given date silently overwritten by another section's doc for that
  // same date (Map keys only on the date, last write wins), corrupting
  // the report for whichever section lost that collision.
  const studentFilter = { class: classId, status: "ACTIVE" };
  if (sectionId) studentFilter.section = sectionId;

  const students = await StudentProfile.find(studentFilter)
    .populate("user", "name email")
    .sort({ rollNumber: 1 });

  const attendanceDocs = await Attendance.find({
    class: classId,
    section: sectionId || null,
    date: { $gte: fromDate, $lte: toDate },
  });

  const attendanceByDate = new Map();
  attendanceDocs.forEach((doc) => attendanceByDate.set(toDateKey(doc.date), doc));

  const weekendDayIndexes = await getWeekendDayIndexes();
  const holidayDateMap = await getHolidayDateMap(fromDate, toDate);

  // NEW: range ke saare calendar days, taaki jis din doc nahi bana wo bhi check ho sake
  const allDates = [];
  for (let d = new Date(fromDate); d <= toDate; d.setDate(d.getDate() + 1)) {
    allDates.push(new Date(d));
  }

  // FIX: unmarked Sunday/Holiday days used to be counted as PRESENT,
  // inflating attendance % and (for holidays specifically) directly
  // contradicting "do not count holidays as present/absent" — they're
  // now their own bucket, excluded from the percentage entirely, same
  // as a genuine weekend day.
  const report = students.map((student) => {
    const studentUserId = String(student.user?._id || student.user);

    let present = 0, absent = 0, leave = 0, holiday = 0, weekend = 0;

    allDates.forEach((day) => {
      const doc = attendanceByDate.get(toDateKey(day));

      if (doc) {
        const record = doc.records.find((r) => String(r.student) === studentUserId);
        if (!record) return; // us din is student ka record hi nahi
        if (record.status === "PRESENT") present += 1;
        else if (record.status === "ABSENT") absent += 1;
        else if (record.status === "LEAVE") leave += 1;
        else if (record.status === "HALF_DAY") present += 1; // counted present for attendance %, salary-style weighting isn't relevant to students
        return;
      }

      if (holidayDateMap.has(toDateKey(day))) {
        holiday += 1;
      } else if (weekendDayIndexes.has(day.getDay())) {
        weekend += 1;
      }
      // warna simply skip (working day tha lekin mark hi nahi hui)
    });

    const totalMarked = present + absent + leave;
    const percentage = totalMarked > 0 ? Number(((present / totalMarked) * 100).toFixed(2)) : 0;

    return {
      student: {
        _id: student._id,
        userId: student.user?._id,
        name: student.user?.name || "",
        email: student.user?.email || "",
        rollNumber: student.rollNumber,
      },
      present, absent, leave, holiday, weekend, totalMarked, percentage,
    };
  });

  const totalDaysMarked = attendanceDocs.length;
  const totalHolidayDays = allDates.filter(
    (d) => !attendanceByDate.has(toDateKey(d)) && holidayDateMap.has(toDateKey(d))
  ).length;
  const totalWeekendDays = allDates.filter(
    (d) => !attendanceByDate.has(toDateKey(d)) && !holidayDateMap.has(toDateKey(d)) && weekendDayIndexes.has(d.getDay())
  ).length;

  res.json(
    new ApiResponse(
      200,
      {
        classId,
        from: fromDate,
        to: toDate,
        totalDaysMarked,
        totalHolidayDays,
        totalWeekendDays,
        // kept for any existing caller still reading this name
        totalHolidayOrSundayDays: totalHolidayDays + totalWeekendDays,
        report,
      },
      "Attendance report generated successfully"
    )
  );
});

// ================= GET MY ATTENDANCE (Student self) =================
// Access: STUDENT only
// Query: ?month=2026-08 (optional filter)

exports.getMyAttendance = asyncHandler(async (req, res) => {
  const studentProfile = await StudentProfile.findOne({ user: req.user._id });
  if (!studentProfile) {
    return res.status(404).json(new ApiResponse(404, null, "Student profile not found"));
  }

  // saare attendance documents nikaalo jisme is student ka record hai, apni class ke
  const attendanceDocs = await Attendance.find({
    class: studentProfile.class,
    "records.student": req.user._id,
  }).sort({ date: 1 });

  // sirf is student ka status extract karo har document se
  const myAttendance = attendanceDocs.map((doc) => {
    const record = doc.records.find(
      (r) => String(r.student) === String(req.user._id)
    );
    return {
      date: doc.date,
      status: record ? record.status : null,
    };
  });

  // quick summary
  const presentCount = myAttendance.filter((a) => a.status === "PRESENT").length;
  const totalCount = myAttendance.length;

  res.json(
    new ApiResponse(
      200,
      { attendance: myAttendance, presentCount, totalCount },
      "Attendance fetched successfully"
    )
  );
});

// ================= GET STUDENT ATTENDANCE =================
// Access: TEACHER / ADMIN / PRINCIPAL / SUPER_ADMIN

exports.getStudentAttendance = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const { classId, from, to } = req.query;

  if (!studentId) {
    return res.status(400).json(new ApiResponse(400, null, "Student ID is required"));
  }

  // FIX: this route allows TEACHER (alongside SUPER_ADMIN/ADMIN/PRINCIPAL),
  // but had no check that the requesting TEACHER is actually assigned to
  // this student's class — any authenticated teacher could pull any
  // student's full attendance history just by knowing their user id.
  // Admin-tier roles are untouched; a TEACHER is now required to be
  // assigned (via TeacherAssignment) to either the class explicitly
  // queried for, or the student's current class if none was given.
  if (req.user.role === "TEACHER") {
    const targetClassId = classId || (await StudentProfile.findOne({ user: studentId }).select("class"))?.class;
    if (!targetClassId || !(await isTeacherAssignedToClass(req.user._id, targetClassId))) {
      return res.status(403).json(new ApiResponse(403, null, "You are not assigned to this student's class"));
    }
  }

  const query = { "records.student": studentId };
  if (classId) query.class = classId;

  let fromDate, toDate;
  if (from || to) {
    query.date = {};
    if (from) {
      fromDate = normalizeDate(from);
      query.date.$gte = fromDate;
    }
    if (to) {
      toDate = new Date(to);
      toDate.setHours(23, 59, 59, 999);
      query.date.$lte = toDate;
    }
  }

  // FIX: populate("class", "className section") selected a `section`
  // field that doesn't exist on Class — a class's sections are a
  // separate collection. Attendance already has its OWN `section`
  // field (set correctly by markAttendance), so that's populated
  // directly and carried into each pushed item below instead.
  const attendanceDocs = await Attendance.find(query)
    .sort({ date: 1 })
    .populate("records.student", "name email")
    .populate("class", "className")
    .populate("section", "name");

  const attendance = [];
  const recordedDateKeys = new Set();

  attendanceDocs.forEach((doc) => {
    const record = doc.records.find(
      (r) => String(r.student?._id || r.student) === String(studentId)
    );
    if (record) {
      attendance.push({ date: doc.date, status: record.status, class: doc.class, section: doc.section, markedBy: doc.markedBy });
      recordedDateKeys.add(toDateKey(doc.date));
    }
  });

  // FIX: unmarked Sunday/Holiday days used to be auto-added as status
  // "PRESENT" — inflating the percentage and, for holidays, directly
  // contradicting "do not count holidays as present/absent". They're
  // now their own status value, excluded from the percentage.
  if (fromDate && toDate) {
    const weekendDayIndexes = await getWeekendDayIndexes();
    const holidayDateMap = await getHolidayDateMap(fromDate, toDate);

    for (let d = new Date(fromDate); d <= toDate; d.setDate(d.getDate() + 1)) {
      const key = toDateKey(d);
      if (recordedDateKeys.has(key)) continue;

      const holiday = holidayDateMap.get(key);
      if (holiday) {
        attendance.push({ date: new Date(d), status: "HOLIDAY", holidayTitle: holiday.title, class: classId || null, markedBy: null, auto: true });
      } else if (weekendDayIndexes.has(d.getDay())) {
        attendance.push({ date: new Date(d), status: "WEEKEND", class: classId || null, markedBy: null, auto: true });
      }
    }

    attendance.sort((a, b) => new Date(a.date) - new Date(b.date));
  }

  const presentCount = attendance.filter((i) => i.status === "PRESENT" || i.status === "HALF_DAY").length;
  const absentCount = attendance.filter((i) => i.status === "ABSENT").length;
  const leaveCount = attendance.filter((i) => i.status === "LEAVE").length;
  const holidayCount = attendance.filter((i) => i.status === "HOLIDAY").length;
  const weekendCount = attendance.filter((i) => i.status === "WEEKEND").length;
  const markedCount = presentCount + absentCount + leaveCount;
  const totalCount = attendance.length;
  const percentage = markedCount > 0 ? Number(((presentCount / markedCount) * 100).toFixed(2)) : 0;

  res.json(
    new ApiResponse(
      200,
      {
        attendance,
        summary: {
          total: totalCount,
          present: presentCount,
          absent: absentCount,
          leave: leaveCount,
          holiday: holidayCount,
          weekend: weekendCount,
          percentage,
        },
      },
      "Student attendance fetched successfully"
    )
  );
});