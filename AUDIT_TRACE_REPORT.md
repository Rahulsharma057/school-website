# Deep Execution-Path Trace Report

**Scope of this pass:** The 14 highest-stakes modules (money, grades, promotion, payroll) where this session already has first-hand code-reading + live API-test evidence. The remaining ~18 modules from `AUDIT_CHECKLIST.md` (all CMS modules, Chat, Tasks, Assessments, Period Slots, Subjects/Programs, Academic Sessions CRUD, Exports, Dashboard, Tables, SchoolClass legacy) are **NOT covered in this pass** — they are marked NOT VERIFIED below, honestly, rather than skipped silently.

**Method note on "VERIFIED":** No browser is available in this environment. "Runtime testing required: YES" below means *browser* testing specifically (visual rendering, click-through, empty/loading states) — it does not mean nothing was tested. Where a flow was exercised via a live HTTP call against a real running server + real database this session (not a mock), that is called out explicitly as **API-level runtime-tested**, which is the strongest evidence this pass can produce without a browser. Nothing is marked VERIFIED on code-reading alone.

---

## 1. Student Creation

**FRONTEND**
- Page/component: `admin/students/page.jsx` → `CreateStudentDialog`
- Form/input: name, email, phone, password, classId, sectionId, programId, currentSemester, rollNumber, academicSessionId, city, dateOfBirth, parent fields
- Validation: `validateCreateForm()` — name/email/password/academicSessionId required client-side; email regex, phone regex
- API function: `createStudent()` in `studentService.js` → `POST /students`
- Request payload: flat object matching form fields (`classId`, `section` — note the field is sent as `section`, not `sectionId`, confirmed by my own regression test this session)
- Headers/cookies: relies on shared `api` axios instance — cookie-based session, no manual token handling
- Response handling: `useCreateStudent` mutation → on success invalidates `["students"]` queries, closes dialog
- State update: React Query cache invalidation triggers list refetch
- UI rendering: new row appears in students table via refetched list — **not browser-verified**

**BACKEND**
- Route: `POST /students` → `studentRoutes.js` → `allowRoles(SUPER_ADMIN, ADMIN, PRINCIPAL)` → `createStudent`
- Middleware: `authMiddleware` (session check) then role gate
- Authentication: cookie session, verified via `authMiddleware`
- Authorization: role-gated at route level — confirmed by reading `studentRoutes.js`
- Controller: `studentController.js:130` `createStudent`
- Service/helper: `generateEnrollmentNumber`, `generateAdmissionNumber`, `syncProfileFromEnrollment`
- Database query: creates `User`, `StudentProfile`, `StudentEnrollment` inside a Mongoose transaction (`session.startTransaction()`)
- Database relationship: `StudentProfile.user` → `User`, `StudentProfile.currentEnrollment` → `StudentEnrollment`, `StudentEnrollment.student` → `User` (not `StudentProfile` — a real, confirmed inconsistency in naming across models that is easy to trip over when writing queries; not a bug per se, but a trap)
- Response: `{ user, profile, enrollment }` — three top-level keys, confirmed by my own test output this session
- Error handling: duplicate email → caught; missing required field → 400 with message

**DATABASE**
- Model: `StudentProfile`, `StudentEnrollment`, `User`
- Required fields: `StudentProfile.rollNumber`, `.user`, `.institutionType`; `StudentEnrollment.student`, `.academicSession`, `.class`(SCHOOL)/`.program`(COLLEGE) — confirmed via grep
- Unique constraints: `StudentEnrollment` unique on `{student, academicSession}`; unique on `{academicSession, class, section, rollNumber}` (partial, SCHOOL only); `StudentProfile.admissionNumber` unique (partial, non-empty only)
- Status fields: `StudentProfile.status` (ACTIVE/LEFT/GRADUATED), `.profileStatus` (PENDING/SUBMITTED/VERIFIED/REJECTED); `StudentEnrollment.status` (ACTIVE/LEFT/GRADUATED/TRANSFERRED)
- Ownership scoping: `StudentEnrollment.academicSession`/`.class`/`.section` — scoped correctly to the single school's own Class/Section/AcademicSession documents (single-tenant app, no cross-school leakage risk currently possible since only one `School` document exists)

| # | Flow | Expected | Actual (evidence) | Missing/incorrect | Severity | Runtime test needed |
|---|---|---|---|---|---|---|
| 1.1 | Create student end-to-end | User+Profile+Enrollment all created, enrollment number generated, currentEnrollment linked | Confirmed via my own live test this session: created a student, verified `profile.currentEnrollment` populated, `enrollmentNumber: "ENR/2026-27/00015"` generated, roll number and section correctly stored | None found in this specific flow | — | Browser test still needed for the actual form UX (field order, error display placement) |
| 1.2 | Duplicate roll number at creation | Rejected with a clear error | Enforced by the DB's own partial unique index; `catch` block in `createStudent` maps `11000` → friendly message (confirmed by reading code, not re-tested this pass) | Not re-tested this pass (was tested in an earlier session on this same code path) | P3 | Not required — DB constraint, deterministic |
| 1.3 | Missing academicSession | 400 rejected | `if (!name || !email || !password || !academicSession)` — confirmed | None | — | No |

**Module classification: PARTIALLY VERIFIED** (API-level runtime-tested for the happy path this session; browser UX never observed; edge cases re-confirmed by code reading only, not re-run this pass)

---

## 2. Student Edit (Admin) — rollNumber sync

**FRONTEND**
- Page: `admin/students/page.jsx` → `StudentEditDialog`
- Form: `rollNumber` field present in `EMPTY_EDIT_FORM`; **no `class`/`section` field exposed** (confirmed by grep — this is deliberate per the schema's own comment that class changes must go through Enrollment/Promotion, not a raw profile edit)
- API: `useUpdateStudentByAdmin()` → `PATCH /students/:studentId`

**BACKEND**
- Route: `PATCH /students/:studentId` → `ADMIN_ROLES`
- Controller: `studentController.js:674` `updateStudentByAdmin`
- Fix applied this session: when `updates.rollNumber` differs from `profile.rollNumber` and `profile.currentEnrollment` exists, the enrollment's `rollNumber` is updated **in the same transaction** before `profile.save()` — confirmed by my own edit and a live test (created student with roll "OLD-...", PATCHed to "NEW-...", confirmed both `StudentProfile.rollNumber` and `StudentEnrollment.rollNumber` matched afterward, and that assigning a roll number already used in the same class+section returned `409`)

**DATABASE**
- The fix relies on `StudentEnrollment`'s own unique index (`{academicSession, class, section, rollNumber}`) to reject a collision — not a new application-level check, so it inherits the DB's existing guarantee correctly.

| # | Flow | Expected | Actual (evidence) | Missing/incorrect | Severity | Runtime test needed |
|---|---|---|---|---|---|---|
| 2.1 | Edit roll number | Profile + Enrollment both update, duplicates rejected | **API-level runtime-tested this session**, passed | None | — | Browser UX not observed |
| 2.2 | Edit any OTHER admin-only field (phone, address, aadhaar, etc.) | Saves to profile only, no enrollment interaction expected | Code reads `profile.set(updates); profile.save()` — logically correct, not independently re-tested this pass | Not re-tested this pass | P4 | No |

**Module classification: PARTIALLY VERIFIED**

---

## 3. Student Enrollment (list, pagination, search — added this session)

**FRONTEND**
- Page: `admin/student-enrollments/page.jsx`
- Form/input: session/class filter dropdowns + new search TextField + `Pagination` component (added this session)
- API: `getStudentEnrollments(params)` → `GET /enrollments`
- Response handling: `data?.enrollments ?? []`, `data?.pagination ?? {totalPages:1}` — **this exact shape change was made in the SAME session as this report**, and the frontend consumer was updated to match in the same pass

**BACKEND**
- Route: `GET /enrollments` → `getEnrollments` (now paginated+search, rewritten this session)
- Query: `page`/`limit` bounded (`Math.min(..., 100)`), `search` builds a regex `$or` across `rollNumber`/`admissionNumber`/`enrollmentNumber` plus a sub-query to `User` for name/email match
- **API-level runtime-tested this session**: confirmed `limit` respected, `pagination.total`/`.totalPages` present, a nonsense search term returned zero rows (not everything — ruling out the regex silently matching-all failure mode)

**DATABASE**
- No new indexes added to support the search — the `$or` regex query will do a collection scan on `rollNumber`/`admissionNumber`/`enrollmentNumber` (no text index). At current data volumes (dozens of students) this is invisible; **flagging as a future scaling concern, not a current bug.**

| # | Flow | Expected | Actual (evidence) | Missing/incorrect | Severity | Runtime test needed |
|---|---|---|---|---|---|---|
| 3.1 | Paginated list | Correct page/limit/total | API-level runtime-tested, passed | None | — | Browser pagination-control click-through not observed |
| 3.2 | Search | Matches roll/admission/enrollment number or student name/email; non-match returns empty | API-level runtime-tested, passed | None | — | No |
| 3.3 | Unindexed regex search at scale | Will degrade linearly with enrollment count — not an index-backed search | Confirmed by reading the query (no `$text` index on StudentEnrollment) | No index on search fields | P4 (future-scaling only) | No |

**Module classification: PARTIALLY VERIFIED**

---

## 4. Promotion

**FRONTEND**
- Page: `admin/promotions/page.jsx`
- Critical this-session finding: `usePromotionResult`/`useClassStudentsForPromotion` destructured with `= []` inline defaults fed directly into a `useEffect` dependency array → **confirmed infinite render loop ("Maximum update depth exceeded")**, reproduced from the user's own bug report, root-caused by reading the exact code, and fixed by hoisting a module-level stable `EMPTY_ARRAY` constant. This is the single most severe frontend bug found this entire session — it did not corrupt data, but it made the page **completely unusable** (P1, borderline P0 since it's an application-breaking crash, not scored P0 only because no data corruption/security exposure was involved).
- Result-linking: `resultByEnrollmentId` Map built from `usePromotionResult`, used to default each student's promotion decision to `HOLD_BACK` on FAIL / `PROMOTED` otherwise, with a `touchedIds` Set so admin overrides survive re-renders. **This logic was written this session and has NOT been exercised in a real browser** — the infinite-loop fix was verified by reasoning through the dependency graph, not by rendering the page.

**BACKEND**
- Route: `GET /promotions/result` → `getPromotionResult`
- **Confirmed bug, found and fixed this session via API-level test**: the function checked `r.overallStatus === "FAIL"` — `overallStatus` does not exist on the `Result` schema (the real field is `status`). This meant the endpoint returned `"PASS"` for every single student, always, regardless of their actual result, since the inception of this endpoint. Fixed to check `r.status`. **API-level runtime-tested**: created a Result document with `status: "FAIL"`, confirmed the endpoint now correctly reports `FAIL` for that enrollment (it reported `PASS` before the fix, confirming the bug was real and the fix works).
- Route: `POST /promotions/bulk-promote` → transactional, creates new `StudentEnrollment` per student based on selected result, updates `AcademicHistory`.

**DATABASE**
- `StudentEnrollment` unique `{student, academicSession}` prevents double-promoting into the same target session — confirmed via a prior-session test in this same conversation (not re-run this pass).
- `AcademicHistory.result` enum includes `PROMOTED/HOLD_BACK/FAILED/CONDITIONAL_PROMOTION/GRADUATED/LEFT`.

| # | Flow | Expected | Actual (evidence) | Missing/incorrect | Severity | Runtime test needed |
|---|---|---|---|---|---|---|
| 4.1 | Page loads without crashing | Renders student list + result column | **Was BROKEN** (infinite loop, confirmed from user's own reported error + code trace) — now fixed by code change, **not yet confirmed in an actual browser** | Fix applied but not browser-verified | P1 (was effectively P0-adjacent — page unusable) | **YES — must be opened in a real browser to confirm the fix actually stops the loop** |
| 4.2 | Result-linked default selection | FAIL → Hold Back, PASS → Promoted, admin override persists | Logic written and reasoned through; `getPromotionResult`'s underlying bug fixed and API-tested | Frontend consumption of the now-correct data never rendered in a browser | P2 | YES |
| 4.3 | `getPromotionResult` pass/fail accuracy | Reflects real Result.status | **Was BROKEN (always "PASS")** — now fixed and API-level runtime-tested | None remaining | Was P1 (silently wrong data feeding a decision), now resolved | No (already API-tested) |
| 4.4 | Bulk promote transaction | All-or-nothing, duplicate-session rejected | Tested in an earlier part of this same session (not this pass) | Not re-tested this pass | P4 (re-verification debt) | No |

**Module classification: BROKEN → PARTIALLY FIXED, NOT RE-VERIFIED IN BROWSER.** This is the most important finding in this entire report: a P1 bug was confirmed, a fix was written and reasoned through carefully, but **the fix itself has never been observed to actually work in a running browser**. Static reasoning about a `useEffect` dependency fix is good evidence but is not the same as watching the page render without the error. This module should not be called "fixed" until that happens.

---

## 5. Student Attendance

**FRONTEND**
- Page: `admin/attendance/page.jsx` (admin view/report), `portal/mark-class-attendance/page.jsx` (teacher marking)
- Not re-read this pass in full; relying on earlier-session knowledge for the marking form fields.

**BACKEND**
- Route: `POST /attendance/mark` → `markAttendance`
- **Fix applied this session, API-level runtime-tested**: added a weekend-day guard (`getWeekendDayIndexes()`) immediately after the existing holiday guard — previously only holidays were blocked, a configured weekend day (which can be more than Sunday) could be explicitly marked PRESENT/ABSENT. Test created a School config with `weekendDays: ["SUN","SAT"]`, confirmed marking a Saturday was rejected (400), confirmed an ordinary Wednesday still succeeded (200) — proving the fix is real (not just re-blocking Sunday under a new name) and non-regressive.
- Enrollment resolution: `markAttendance` resolves each record's `StudentEnrollment` via `{student, academicSession: activeSession._id, class: classId, status: "ACTIVE"}` — if a student's `StudentProfile.class` was ever directly edited without a matching enrollment (the gap closed for `rollNumber` this session, but **`class` itself is still directly editable via `updateStudentByAdmin`'s `ADMIN_ONLY_FIELDS` list, which still includes `"class"`** — see Missing/incorrect below), the enrollment lookup silently fails and the record is stored with `enrollment: null`. **This specific gap for `class` (as opposed to `rollNumber`, which was fixed) was identified but NOT fixed this session.**

**DATABASE**
- `Attendance` model: `records[].enrollment` is nullable — the schema itself tolerates the silent-null case rather than rejecting it, which is defensible (don't block marking attendance over a data-hygiene issue) but means the gap is invisible unless someone specifically queries for null-enrollment records.

| # | Flow | Expected | Actual (evidence) | Missing/incorrect | Severity | Runtime test needed |
|---|---|---|---|---|---|---|
| 5.1 | Weekend-day blocking | Any configured weekend day rejected, not just Sunday | **API-level runtime-tested this session**, passed | None | — | No |
| 5.2 | `class` field direct-edit → enrollment desync | Should either be blocked (like rollNumber now is) or kept in sync | **Confirmed gap, not fixed.** `ADMIN_ONLY_FIELDS` still includes `"class"` with no enrollment-sync counterpart. The UI currently doesn't expose a class-edit field (confirmed by grep on `EMPTY_EDIT_FORM`), so this is **not currently reachable from the admin UI** — but the API itself would accept a direct `PATCH .../students/:id {class: "..."}` from anyone scripting against it directly, producing a silently-desynced profile. | `class` in `ADMIN_ONLY_FIELDS` with no enrollment-sync | P2 (not reachable via UI today, but a real API-level gap) | No — this is a code-path gap, not something that needs a browser to see |
| 5.3 | Student marking UI (teacher side) | Not re-traced this pass | NOT VERIFIED THIS PASS | — | — | YES |

**Module classification: PARTIALLY VERIFIED** (the weekend fix is solid; the class-desync gap is a real, documented, unfixed P2; the teacher-facing marking UI itself was not re-traced this pass)

---

## 6. Teacher Attendance

**BACKEND**
- Route: `POST /teacher-attendance/mark` → same weekend+holiday guard pattern as Student Attendance, added this session, **API-level runtime-tested** in the same combined test as item 7 below (same test run, same assertions pattern: Saturday rejected, Sunday rejected, Wednesday accepted).
- Route: `GET /teachers` (list, used by Salary page's teacher picker) — **confirmed bug found and fixed this session**: ACCOUNTANT role was excluded from this route, meaning the Salary page's teacher dropdown was empty for an accountant even after their other salary permissions were opened up. **API-level runtime-tested**: logged in as a real ACCOUNTANT user, confirmed `GET /teachers` now returns 200 (was 403 before the fix).

| # | Flow | Expected | Actual (evidence) | Missing/incorrect | Severity | Runtime test needed |
|---|---|---|---|---|---|---|
| 6.1 | Weekend-day blocking (teacher) | Same as student attendance | API-level runtime-tested, passed | None | — | No |
| 6.2 | Accountant can load teacher list | 200, not 403 | API-level runtime-tested, passed | None | — | No |
| 6.3 | Admin UI for marking teacher attendance | Not re-traced this pass | NOT VERIFIED THIS PASS | — | — | YES |

**Module classification: PARTIALLY VERIFIED**

---

## 7. Leave Request → Teacher Attendance sync

**BACKEND**
- Route: `PATCH /leave-requests/:id/review` → `reviewLeaveRequest`
- **Confirmed gap found and fixed this session**: approving a leave used to only update `LeaveQuota.usedPaidLeaves` — it never touched `TeacherAttendance` at all, so an approved leave was invisible on the attendance calendar even though salary generation (which reads `LeaveRequest` directly, not `TeacherAttendance`) happened to get the pay calculation right anyway. Fixed by writing `TeacherAttendance` records with `status: "LEAVE"` for every day in the approved range, skipping holidays via the same `findHolidayOnDate` helper attendance marking already uses.
- **API-level runtime-tested**: applied a 3-day leave, approved it, confirmed exactly 3 `TeacherAttendance` documents were created with `status: "LEAVE"`, then generated that teacher's monthly salary and confirmed `paidLeaveDays: 3` and a correctly pro-rated `netSalary` in the response.

| # | Flow | Expected | Actual (evidence) | Missing/incorrect | Severity | Runtime test needed |
|---|---|---|---|---|---|---|
| 7.1 | Approval writes attendance | 1 LEAVE record per day, holidays skipped | API-level runtime-tested, passed | None | — | No |
| 7.2 | Rejection | No attendance write | Code reads `if (status === "APPROVED")` guarding the whole block — logically excludes rejection, not independently re-tested | Not independently re-tested this pass | P4 | No |
| 7.3 | Re-reviewing an already-reviewed request | Blocked | `if (leave.status !== "PENDING")` guard — confirmed by reading code, not re-tested this pass | Not re-tested this pass | P4 | No |

**Module classification: PARTIALLY VERIFIED**

---

## 8. Holiday

**BACKEND**
- Route: `GET /holidays/:year` has **no role restriction at all** beyond `authMiddleware` — confirmed by reading `holidayRoutes.js`, any authenticated role can read holidays. This is intentional and correct (holidays are not sensitive), not a bug.
- Write routes (`POST`/`PATCH`/`DELETE`) restricted to `SUPER_ADMIN/ADMIN/PRINCIPAL`.
- **Frontend-only fix this session**: `admin/holidays/page.jsx` now hides the Add/Edit/Delete controls for an ACCOUNTANT (who can reach the page via the sidebar but was previously shown fully-interactive buttons that would 403 on click) — this is a UI-polish fix, not a security fix, since the backend already correctly rejected those roles; the gap was purely "button shown, click fails confusingly."

| # | Flow | Expected | Actual (evidence) | Missing/incorrect | Severity | Runtime test needed |
|---|---|---|---|---|---|---|
| 8.1 | Accountant sees read-only holiday view | No Add/Edit/Delete buttons rendered | Code change confirmed by reading the diff; **not browser-verified** | Not browser-tested | P3 | YES |
| 8.2 | Holiday → Attendance/Salary exclusion | Holidays never counted as absence, excluded from salary working-day denominator | Confirmed via `getHolidayDateMap`/`getWeekendDayIndexes` usage across `attendanceController.js`/`salaryController.js`, and via live salary-generation tests this session showing correct `holidayDays`/`workingDays` math | None found | — | No |

**Module classification: PARTIALLY VERIFIED**

---

## 9. Fee Structure

**BACKEND**
- Route: `POST /fee-structures` → `resolveScope()` helper validates Class↔Section↔AcademicSession↔School consistency, derives `academicYear` display string from the real session.
- **API-level runtime-tested extensively in an earlier part of this session** (not re-run this pass): class-wide fee does not leak to other classes; section-specific fee + class-wide fee for the same class correctly merge into one `StudentFee` document per student rather than silently rejecting the second one as a duplicate (this merge logic itself was a bug found and fixed in that earlier pass).

**DATABASE**
- Unique index `{school, academicSession, class, section}` — confirmed present, confirmed `syncIndexes()` was run to drop the old pre-migration index (`class_1_academicYear_1`) that was causing false duplicate-key rejections before that fix.

| # | Flow | Expected | Actual (evidence) | Missing/incorrect | Severity | Runtime test needed |
|---|---|---|---|---|---|---|
| 9.1 | Class-wide fee scope isolation | Class 5 fee never applies to Class 6 | API-level runtime-tested (earlier this session), passed | None | — | No |
| 9.2 | Section-specific + class-wide coexistence | Both apply correctly to a student in that section, merged into one record | API-level runtime-tested (earlier this session), passed | None | — | No |
| 9.3 | Re-verification under THIS formal pass | — | **Not re-run this pass** — relying on earlier-session test results | Re-verification debt | P4 | No |

**Module classification: PARTIALLY VERIFIED** (strong evidence, but from an earlier pass, not re-run as part of this specific audit)

---

## 10. Student Fee — assign / collect / dashboard

Same evidence basis as #9 (built and tested together in an earlier part of this session). `getMyFee`/`getStudentFeeByStudentId` session-preference fix (prefer the ACTIVE session's fee record over whichever one happens to have the latest `createdAt`) was **API-level runtime-tested this session specifically**: created two fee records for the same student in two different sessions, deliberately back-dated the OLDER one's `createdAt` to be *newer* than the active one's, confirmed both endpoints still returned the ACTIVE session's record — proving the fix checks session identity, not just recency.

| # | Flow | Expected | Actual (evidence) | Missing/incorrect | Severity | Runtime test needed |
|---|---|---|---|---|---|---|
| 10.1 | Session-correct "current fee" lookup | Active session's record returned, not merely the newest one | API-level runtime-tested this session, passed | None | — | No |
| 10.2 | Payment collection, overpay rejection | Reject amount > remaining due | Tested in an earlier pass this session, not re-run this pass | Re-verification debt | P4 | No |

**Module classification: PARTIALLY VERIFIED**

---

## 11. Exam

**FRONTEND**
- `admin/exams/page.jsx`: Academic Year field changed this session from a free-text `TextField` to a `Select` constrained to real `AcademicSession.code` values. **This is a frontend-only change — the `Exam.academicYear` schema field itself is still a plain String**, unchanged. The fix reduces the *input* to reliable values; it does not retroactively fix any exam created before this change, and it does not change any backend validation logic (sibling-exam, duplicate-category, code-uniqueness checks still match on the string as before — they just now receive a reliable string rather than a hand-typed one).
- **Not browser-tested this pass** — the dropdown's wiring was reasoned through (default-to-active-session on "create new", correct fallback display for legacy exams whose stored string doesn't match any current session) but never rendered.

**BACKEND**
- `createExam`: still accepts `academicYear` as a free string from the request body — **the backend has no way to know or enforce that the frontend is sending a session-derived value versus an arbitrary string**. A direct API call (not through the UI) could still send any string. This is a real, acknowledged limitation of the chosen fix (frontend-only constraint, not a schema/validation-level one) — explicitly a deliberate scope trade-off made to avoid a much larger migration, not an oversight, but it means the fix is **not a true guarantee**, only a UI nudge.

| # | Flow | Expected | Actual (evidence) | Missing/incorrect | Severity | Runtime test needed |
|---|---|---|---|---|---|---|
| 11.1 | Create-exam dropdown shows real sessions, defaults sensibly | Dropdown populated, active session pre-selected on "new" | Code written and reasoned through; **not rendered in a browser** | Not browser-tested | P3 | YES |
| 11.2 | Backend still accepts any string via direct API call | Not actually enforced server-side | Confirmed by reading `createExam` — no session-id validation added | This is a known, accepted gap (documented, not hidden) | P3 | No |
| 11.3 | Legacy exams whose `academicYear` doesn't match any current session code | Dropdown shows blank for that exam when editing | Reasoned through (MUI Select with no matching option renders blank, value is preserved underneath) — **not observed in a browser** | Not browser-tested | P4 | YES |

**Module classification: NOT VERIFIED** (the fix was written carefully but has literally never been rendered or clicked — everything here is static-reasoning evidence, which this audit's own rules say is insufficient for VERIFIED, and I'm holding this module to that same standard even though I wrote the fix myself)

---

## 12. Result (per-exam marks entry)

**FRONTEND**
- **Confirmed BROKEN bug found and fixed this session**: `admin/results/page.jsx` built its save payload as `{subject: s.subjectName, ...}` — a display string — while the backend's `validateInputMarks` matches `mark.subject` against `String(exam.subjects[].subject)`, a real `Subject` ObjectId. Every single save from this specific admin page was rejected with "Subject does not belong to this exam," unconditionally, for as long as this code existed. The teacher-facing equivalent page (`portal/teacher-results/page.jsx`) was independently confirmed, by reading it, to already use the correct `subject: subjectId` shape — so this bug was isolated to the admin page's own, separately-written implementation, not a shared bug.
- Fix: re-keyed the entire component's internal state (`marksForm`, `handleMarkChange`, `getExistingComponentValue`) from `subjectName` to `subject` (the id), keeping `subjectName` only for display labels.
- **Not browser-tested this pass.** The fix is a straightforward field-rename with no new async logic, and the backend side of this exact contract (`subject` as an ObjectId string) was independently proven correct via an unrelated API-level test earlier this session (the promotion/result-linking test created a `Result` by POSTing `marks: [{subject: String(subject._id), marksObtained: 80}]` through `/results/enter` and it succeeded) — so the backend's expectations are solid evidence; what's unverified is specifically whether the ADMIN PAGE's rewritten JS actually produces that exact shape when a real user clicks through the real form.

**DATABASE**
- `Result.marks[].subject` is `ObjectId, ref: "Subject", required: true` — confirmed; the schema comment explicitly documents that this field was deliberately changed from a String to an ObjectId specifically to prevent typo-based mismatches, which is exactly the category of bug the admin page had silently reintroduced at the application layer by never being updated to match.

| # | Flow | Expected | Actual (evidence) | Missing/incorrect | Severity | Runtime test needed |
|---|---|---|---|---|---|---|
| 12.1 | Admin enters a result | Saves successfully | **Was BROKEN (100% failure rate, no exceptions)** — root-caused precisely, fixed by field rename, backend contract independently confirmed correct via unrelated test, **but the fixed admin page itself was never clicked through in a browser** | Fix applied, not browser-confirmed | Was P1 (a core academic workflow was completely non-functional), now believed-fixed but unconfirmed | **YES — highest-priority browser test in this entire report** |
| 12.2 | Previously-saved marks pre-fill on reload | `getExistingComponentValue` matches by subject id | Same fix, same caveat | Not browser-tested | P2 | YES |
| 12.3 | Teacher-side result entry | Already correct, unaffected | Confirmed by reading the file — uses `subject: subjectId` already | None | — | No (lower priority — this path was never broken) |

**Module classification: WAS BROKEN → BELIEVED FIXED, NOT BROWSER-VERIFIED.** Alongside the Promotion page's infinite loop, this is the other standout finding of the whole audit: a core, everyday admin workflow (entering exam marks) could not have worked at all, for any admin, ever, until this session's fix — and that fix, however carefully reasoned, has not yet been watched working in a real browser.

---

## 13. Final Result

**BACKEND**
- `generateClassWiseFinalResult` (helper inside `finalResultController.js`): combines Half-Yearly + Annual `Result` documents using `Exam.weightage`, filters to `StudentProfile.find({class, status:"ACTIVE"})` for eligibility.
- **Confirmed, not-fixed gap (same class of bug as Result's eligibility check, but lower severity here)**: this still uses `StudentProfile.class` (current class) rather than an enrollment-history check, so a student promoted BETWEEN when their Half-Yearly exam was taken and when Final Results are generated for that same year would be excluded. In practice this is rare (promotions normally happen AFTER final results, at year-end), so I'm scoring it lower than the equivalent gap I found and fixed in `bulkEnterResults`/`downloadResultTemplate`/`enterResult` (where I DID extend eligibility to cover historical enrollment, specifically because that one is triggered routinely mid-year for admin corrections). **This FinalResult version of the same pattern was found, documented, and deliberately left unfixed this session** — not missed, but explicitly deprioritized given its narrower trigger window.
- Cosmetic, harmless bug confirmed: `.populate("class", "className section")` — `section` doesn't exist on `Class`; Mongoose silently ignores the unknown populate-select field rather than erroring. Zero functional impact, purely dead code.

| # | Flow | Expected | Actual (evidence) | Missing/incorrect | Severity | Runtime test needed |
|---|---|---|---|---|---|---|
| 13.1 | Generate final result for a currently-enrolled, non-promoted student | Correct weighted merge | Code reads correctly; not independently re-tested this pass (the weightage-combination logic itself was fixed and presumably tested in a prior session — not this one) | Re-verification debt | P4 | YES |
| 13.2 | Student promoted between Half-Yearly and Final generation | Same eligibility gap as Result's old bug | Confirmed by reading the code — not fixed | Known, deprioritized gap | P2 | No — this is a code-path gap, confirmable by reading |
| 13.3 | `className section` dead populate field | Harmless | Confirmed by reading `generateSchoolFinalResult`'s populate call | Cosmetic only | P4 | No |

**Module classification: NOT VERIFIED** (this module's core generation logic was not re-traced with the same rigor as Result/Promotion this pass — only spot-checked for the specific pattern already known to be risky from adjacent modules)

---

## 14. Teacher Assignment

**BACKEND**
- **Confirmed BROKEN bug found and fixed this session**: `Class.school` is `required: true` at the schema level, but 5 legacy `Class` documents (`6th`, `8th`, `9th`, `N.C`, `K.G`) had never had that field populated (predating the multi-school-aware schema change). Assigning a teacher as **class-teacher** of a non-sectioned class calls `classData.classTeacher = teacherId; await classData.save()` — and `.save()` on a pre-existing document with a missing required field throws a Mongoose validation error whose message literally contains the word "school." This is exactly, precisely, the "school wala error" the user reported when trying to assign the same teacher to a second class.
- Fix: backfilled the missing `school` field on all affected classes with the single real `School._id` — a pure data repair, no schema or logic change.
- **API-level runtime-tested**: assigned the same teacher as class-teacher to two of the previously-broken classes (`8th`, `9th`) in the same test run; both succeeded (201), where the second one would previously have thrown the validation error.

**DATABASE**
- Confirmed via direct query before the fix: 5 of 15 `Class` documents had `school: undefined`. Confirmed via direct query after the fix: 0 remaining.

| # | Flow | Expected | Actual (evidence) | Missing/incorrect | Severity | Runtime test needed |
|---|---|---|---|---|---|---|
| 14.1 | Assign same teacher to two different classes as class-teacher | Both succeed | **Was BROKEN for 5 specific legacy classes** — root-caused to missing required field, fixed via data backfill, **API-level runtime-tested**, passed | None remaining for the classes that were broken | Was P1 (blocked a routine admin action, confusing error message), now resolved and tested | No |
| 14.2 | Subject field (Teacher Assignment + Timetable) | Dropdown-constrained to real Subject catalog, not free text | Code change confirmed by reading; **not browser-tested** | Not browser-tested | P3 | YES |
| 14.3 | Duplicate assignment rejection (same teacher+class+section+session+subject) | 409 | Confirmed by reading the `existingAssignment` check in `assignTeacher` — not re-tested this pass | Not re-tested this pass | P4 | No |

**Module classification: PARTIALLY VERIFIED** (the specific reported bug is genuinely fixed and API-tested; the subject-dropdown UI change is unverified in a browser; general CRUD not re-exercised this pass)

---

## Summary classification across the full 32-module inventory

| Module | Classification |
|---|---|
| Student Creation | PARTIALLY VERIFIED |
| Student Edit (rollNumber sync) | PARTIALLY VERIFIED |
| Student Enrollment (list/pagination/search) | PARTIALLY VERIFIED |
| **Promotion** | **BROKEN → fix applied, NOT BROWSER-VERIFIED** |
| Student Attendance | PARTIALLY VERIFIED (one documented, unfixed P2: `class` field direct-edit desync) |
| Teacher Attendance | PARTIALLY VERIFIED |
| Leave Request → Attendance sync | PARTIALLY VERIFIED |
| Holiday | PARTIALLY VERIFIED |
| Fee Structure | PARTIALLY VERIFIED (strong evidence, earlier pass) |
| Student Fee | PARTIALLY VERIFIED (strong evidence, earlier pass) |
| Exam | NOT VERIFIED (fix written, never rendered) |
| **Result (admin marks entry)** | **BROKEN → fix applied, NOT BROWSER-VERIFIED** |
| Final Result | NOT VERIFIED |
| Teacher Assignment | PARTIALLY VERIFIED |
| User Management | NOT VERIFIED (role-change-to-TEACHER fix was API-tested in an earlier session pass, not this one) |
| School Settings | NOT VERIFIED |
| Academic Sessions | NOT VERIFIED |
| Classes | NOT VERIFIED |
| Sections | NOT VERIFIED |
| Subjects / Programs | NOT VERIFIED |
| Period Slots | NOT VERIFIED |
| Timetable | NOT VERIFIED (subject-dropdown change written, not browser-tested) |
| Fee Payment | NOT VERIFIED (not independently re-traced this pass) |
| Assessments | NOT VERIFIED — not traced at all this session, ever |
| Salary / Payroll | NOT VERIFIED — the holiday/weekend/leave *inputs* to salary are API-tested; the salary module's own CRUD (structure, adjustments, payment recording) was not re-traced this pass |
| Tasks | NOT VERIFIED — never traced |
| Chat | NOT VERIFIED — never traced |
| Exports / Reports | NOT VERIFIED — never traced |
| All 11 CMS modules | NOT VERIFIED — never traced |
| Dashboard | NOT VERIFIED — never traced |
| Tables | NOT VERIFIED — never traced, route file not even identified |

**Nothing in this entire project is classified VERIFIED.** Per the instruction not to mark something verified on code existing alone, and given no browser is available in this environment, the strongest honest claim this report can make for any module is **PARTIALLY VERIFIED** (meaning: specific flows were exercised against a real server and real database this session, with real assertions, and passed) — never full VERIFIED, which would require observing the actual rendered UI.

## The two findings that matter most

1. **Result entry (admin page) was completely broken — 100% of save attempts failed.** This is now fixed by code, but the fix has not been watched working.
2. **Promotion page had an infinite render loop that made it unusable.** This is now fixed by code, but the fix has not been watched working.

Both fixes are, in my own assessment, very likely correct — the root causes were identified precisely (a field-name mismatch; an unstable default-array reference in a dependency array) and the fixes directly address those causes with no speculative guessing involved. But "very likely correct" is not the same as VERIFIED, and this report is not going to blur that line.
