const AcademicSession = require("../models/AcademicSession");

// ======================================================
// resolveAcademicSession
//
// Exam/Result have historically stored only a free-text academicYear
// string ("2025-2026"), which can drift in format from AcademicSession's
// own code/academicYear/name/displayName fields ("2026-27", "#25-26",
// "Session 2027") even when they mean the same year. An exact string
// match would silently fail to link them. extractStartYear() pulls out
// just the starting calendar year from either side and compares THAT,
// so "2026-2027" and "2026-27" resolve to the same session.
//
// Best-effort and non-blocking: if nothing matches, returns null and
// the caller proceeds without a link (exactly like today, before this
// field existed) rather than failing the request.
// ======================================================

function extractStartYear(text) {
  if (!text) return null;

  const fourDigit = String(text).match(/(\d{4})/);
  if (fourDigit) return parseInt(fourDigit[1], 10);

  const twoDigit = String(text).match(/(\d{2})/);
  if (twoDigit) {
    const yy = parseInt(twoDigit[1], 10);
    return yy < 50 ? 2000 + yy : 1900 + yy;
  }

  return null;
}

async function resolveAcademicSessionId({ academicSessionId, academicYear, session } = {}) {
  // Explicit id always wins — this is the precise, non-guessing path
  // a caller should prefer once it has a real AcademicSession to hand.
  if (academicSessionId) {
    let query = AcademicSession.findById(academicSessionId).select("_id");
    if (session) query = query.session(session);
    const doc = await query;
    return doc ? doc._id : null;
  }

  if (!academicYear) return null;

  const targetYear = extractStartYear(academicYear);
  if (targetYear === null) return null;

  // Deliberately only code + academicYear here, NOT name/displayName —
  // real data showed those two are internally consistent with each
  // other (both represent the session's actual start year) while
  // displayName is a free-text human label that can be off by a year
  // ("Session 2026" for the 2025-26 session) and produces false
  // ambiguity when two sessions' displayNames happen to collide.
  let find = AcademicSession.find().select("code academicYear");
  if (session) find = find.session(session);
  const sessions = await find;

  for (const s of sessions) {
    const candidates = [s.code, s.academicYear];
    if (candidates.some((c) => extractStartYear(c) === targetYear)) {
      return s._id;
    }
  }

  return null;
}

module.exports = { resolveAcademicSessionId, extractStartYear };
