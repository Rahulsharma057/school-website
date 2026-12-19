const Holiday = require("../models/Holiday");
const School = require("../models/School");

const toDateKey = (date) => new Date(date).toISOString().slice(0, 10);

const DAY_INDEX = { SUN: 0, MON: 1, TUE: 2, WED: 3, THU: 4, FRI: 5, SAT: 6 };

// School.weekendDays is a configurable list (default ["SUN"]) — this
// was previously hardcoded to Sunday everywhere. Cached per-process
// call site isn't worth it (School is a single tiny document and this
// only runs for report/salary generation, not hot paths).
async function getWeekendDayIndexes() {
  const school = await School.findOne().select("weekendDays").lean();
  const days = school?.weekendDays?.length ? school.weekendDays : ["SUN"];
  return new Set(days.map((d) => DAY_INDEX[d]).filter((i) => i !== undefined));
}

// Expands every holiday overlapping [fromDate, toDate] into one entry
// per calendar day it covers (so a 3-day holiday counts as 3 days, not
// 1 document) and returns a Map of dateKey -> holiday doc. This is the
// single source of truth "is this day a holiday, and which one" —
// salary calculation, attendance marking, and attendance reports all
// go through this so they can never disagree with each other.
async function getHolidayDateMap(fromDate, toDate, { school, academicSession } = {}) {
  const query = { isActive: { $ne: false } };
  if (school) query.school = school;
  if (academicSession) query.academicSession = academicSession;

  const holidays = await Holiday.find(query).lean();

  const map = new Map();
  const rangeStart = new Date(fromDate);
  const rangeEnd = new Date(toDate);

  for (const holiday of holidays) {
    const holidayStart = new Date(holiday.date);
    const holidayEnd = holiday.endDate ? new Date(holiday.endDate) : new Date(holiday.date);

    if (holidayEnd < rangeStart || holidayStart > rangeEnd) continue; // no overlap

    const start = holidayStart < rangeStart ? rangeStart : holidayStart;
    const end = holidayEnd > rangeEnd ? rangeEnd : holidayEnd;

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      map.set(toDateKey(d), holiday);
    }
  }

  return map;
}

async function getHolidayDateSet(fromDate, toDate, opts) {
  const map = await getHolidayDateMap(fromDate, toDate, opts);
  return new Set(map.keys());
}

// Single-date convenience — used when marking attendance for one day.
async function findHolidayOnDate(date, opts) {
  const map = await getHolidayDateMap(date, date, opts);
  return map.get(toDateKey(date)) || null;
}

function isNonWorkingDay(date, holidayDateSet, weekendDayIndexes) {
  const weekend = weekendDayIndexes
    ? weekendDayIndexes.has(date.getDay())
    : date.getDay() === 0; // fallback: Sunday, for any caller not yet passing weekendDayIndexes
  return weekend || holidayDateSet.has(toDateKey(date));
}

// NEW — range ke andar sirf working days count karo (weekend/Holiday exclude)
// Leave aur Salary dono isi se hisaab lagayenge, taaki denominator
// (workingDays) aur numerator (paidLeaveDays) hamesha same basis pe rahein
function countWorkingDaysInRange(start, end, holidayDateSet, weekendDayIndexes) {
  let count = 0;
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    if (!isNonWorkingDay(d, holidayDateSet, weekendDayIndexes)) count++;
  }
  return count;
}

// Leave requests store their own fromDate/toDate, which can run past the
// reporting window being computed for (a salary month, a quota year).
// This clips the leave to [clipFrom, clipEnd] first, then counts only the
// actual working days inside that clipped span — so a leave that crosses
// a weekly-off or a Holiday never has those off-days counted as leave,
// paid or unpaid (that's the "no sandwich rule" requirement: an off-day
// next to/inside a leave block isn't consumed leave, it was already off).
function countLeaveDaysInRange(leaveFrom, leaveTo, clipFrom, clipEnd, holidayDateSet, weekendDayIndexes) {
  const start = new Date(Math.max(new Date(leaveFrom), new Date(clipFrom)));
  const end = new Date(Math.min(new Date(leaveTo), new Date(clipEnd)));

  if (start > end) return 0;

  return countWorkingDaysInRange(start, end, holidayDateSet, weekendDayIndexes);
}

module.exports = {
  toDateKey,
  getWeekendDayIndexes,
  getHolidayDateMap,
  getHolidayDateSet,
  findHolidayOnDate,
  isNonWorkingDay,
  countWorkingDaysInRange,
  countLeaveDaysInRange,
};
