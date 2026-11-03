/**
 * Migration: backfill Exam.academicSession / Result.academicSession
 * from their existing free-text academicYear string.
 *
 * WHY: Exam and Result historically only stored academicYear as a plain
 * string ("2025-2026"). New code (examController.createExam/updateExam,
 * resultController.enterResult) now also sets a real academicSession
 * ObjectId going forward. This script backfills that link onto EXISTING
 * records so old exams/results get it too, using the same fuzzy
 * "starting year" match resolveAcademicSession.js uses (because the
 * exact strings don't line up — e.g. real data in this DB has Exam
 * academicYear "2026-2027" against AcademicSession.code "2026-27").
 *
 * SAFE BY DESIGN:
 *   - Only ever SETS academicSession on records where it is currently
 *     null/missing. Never touches academicYear, never deletes anything,
 *     never modifies any other field.
 *   - Does not run on require() — must be invoked directly:
 *       node scripts/migrateExamResultAcademicSession.js
 *   - Add --dry-run to only report what WOULD change, without writing.
 *
 * Run it once per environment after deploying the academicSession
 * schema field. Safe to re-run — it only ever acts on records that
 * still have academicSession: null.
 */

const mongoose = require("mongoose");
require("dotenv").config();

const Exam = require("../src/models/Exam");
const Result = require("../src/models/Result");
const AcademicSession = require("../src/models/AcademicSession");
const { extractStartYear } = require("../src/utils/resolveAcademicSession");

const DRY_RUN = process.argv.includes("--dry-run");

async function buildYearIndex() {
  const sessions = await AcademicSession.find().select("code academicYear").lean();
  // yearIndex: startYear (number) -> AcademicSession._id
  // If two sessions share the same start year, the first one found wins
  // and this is reported, since that's a real ambiguity a human should
  // resolve, not something the script should silently guess at.
  //
  // Deliberately only code + academicYear (NOT name/displayName) — see
  // resolveAcademicSession.js for why: displayName is a free-text human
  // label that can be off by a year from the session's actual start
  // year and produces false ambiguity.
  const yearIndex = new Map();
  const ambiguousYears = new Set();

  for (const s of sessions) {
    const candidates = [s.code, s.academicYear];
    const years = new Set(candidates.map(extractStartYear).filter((y) => y !== null));

    for (const year of years) {
      if (yearIndex.has(year) && String(yearIndex.get(year)) !== String(s._id)) {
        ambiguousYears.add(year);
      } else {
        yearIndex.set(year, s._id);
      }
    }
  }

  return { yearIndex, ambiguousYears, sessions };
}

async function migrateCollection(Model, label) {
  const docs = await Model.find({
    $or: [{ academicSession: null }, { academicSession: { $exists: false } }],
  }).select("_id academicYear");

  console.log(`\n${label}: ${docs.length} record(s) without academicSession.`);

  const { yearIndex, ambiguousYears } = await buildYearIndex();

  let matched = 0;
  let unmatched = 0;
  let ambiguous = 0;
  const unmatchedIds = [];
  const ambiguousIds = [];

  for (const doc of docs) {
    const startYear = extractStartYear(doc.academicYear);

    if (startYear === null || !yearIndex.has(startYear)) {
      unmatched += 1;
      unmatchedIds.push({ id: String(doc._id), academicYear: doc.academicYear });
      continue;
    }

    if (ambiguousYears.has(startYear)) {
      ambiguous += 1;
      ambiguousIds.push({ id: String(doc._id), academicYear: doc.academicYear, startYear });
      continue;
    }

    const academicSessionId = yearIndex.get(startYear);
    matched += 1;

    if (!DRY_RUN) {
      await Model.updateOne({ _id: doc._id }, { $set: { academicSession: academicSessionId } });
    }
  }

  console.log(`  Matched${DRY_RUN ? " (dry-run, not written)" : ""}: ${matched}`);
  console.log(`  Unmatched (no AcademicSession found for that year — left untouched): ${unmatched}`);
  if (unmatchedIds.length) {
    unmatchedIds.forEach((u) => console.log(`    - ${label} ${u.id} | academicYear="${u.academicYear}"`));
  }
  console.log(`  Ambiguous (two sessions share that start year — left untouched, resolve manually): ${ambiguous}`);
  if (ambiguousIds.length) {
    ambiguousIds.forEach((a) =>
      console.log(`    - ${label} ${a.id} | academicYear="${a.academicYear}" | startYear=${a.startYear}`),
    );
  }

  return { matched, unmatched, ambiguous };
}

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected to database.");
  if (DRY_RUN) console.log("*** DRY RUN — no writes will be made ***");

  const { ambiguousYears, sessions } = await buildYearIndex();
  if (ambiguousYears.size) {
    console.log(
      `\nWARNING: ${ambiguousYears.size} start-year(s) are shared by more than one AcademicSession ` +
        `(out of ${sessions.length} total sessions) — any Exam/Result landing on one of those years will ` +
        `be reported as "ambiguous" below and left untouched rather than guessed.`,
    );
  }

  const examResult = await migrateCollection(Exam, "Exam");
  const resultResult = await migrateCollection(Result, "Result");

  console.log("\n=== SUMMARY ===");
  console.log(
    `Exam:   matched ${examResult.matched}, unmatched ${examResult.unmatched}, ambiguous ${examResult.ambiguous}`,
  );
  console.log(
    `Result: matched ${resultResult.matched}, unmatched ${resultResult.unmatched}, ambiguous ${resultResult.ambiguous}`,
  );
  console.log("\nNo record was deleted. academicYear was left untouched on every record.");

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("MIGRATION FAILED:", err);
  process.exit(1);
});
