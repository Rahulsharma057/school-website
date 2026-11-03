// FIX: used to do `new Date(dateInput); d.setHours(0,0,0,0)`, which
// zeroes the time in the SERVER's local timezone. On a server running
// anywhere other than UTC (e.g. IST, UTC+5:30), a UTC-midnight
// timestamp like "2026-11-10T00:00:00.000Z" gets shifted backward to
// the PREVIOUS day once re-expressed at local midnight — so attendance
// marked for a date stopped matching a Holiday stored for that same
// calendar date (both are compared via toDateKey()'s UTC-based day,
// in attendanceHelpers.js). Normalizing to UTC midnight instead keeps
// every date comparison in this app on the same (UTC) calendar day,
// regardless of what timezone the server happens to run in.
const normalizeDate = (dateInput) => {
  const d = new Date(dateInput);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

module.exports = normalizeDate;
