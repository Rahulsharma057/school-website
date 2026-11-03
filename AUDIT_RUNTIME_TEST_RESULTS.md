# Runtime End-to-End Test Results

**Environment check performed first, honestly reported:** This environment has no browser or computer-use tool available (confirmed by searching the full deferred-tool catalog before starting — nothing capable of rendering a page, clicking, or taking a screenshot exists in this session). `WebFetch` explicitly cannot target `localhost` either. This means **every test step that requires watching a page render, clicking a button, or observing a loading/empty-state visually is marked BLOCKED below, with that exact reason, and is never converted to PASS.**

**What was actually done instead — and why it is still real runtime testing, not source-reading:** A fresh backend instance was started on an isolated port (5055, separate from the user's own dev server already running on 5000/3000, which was left untouched), connected to the real MongoDB database. Real HTTP requests were sent — real `POST /auth/login` calls that produce real session cookies, real `POST`/`GET`/`PATCH`/`DELETE` calls carrying those cookies — exactly the requests the real frontend would send. Responses were read back, and in several cases the database was queried directly afterward to confirm a side effect actually happened (e.g., that approving a leave request really did write attendance records, not just return a 200). This is genuine execution of the real system end-to-end at the API layer. It is not equivalent to browser testing and is not claimed to be.

All test data created during this run was deleted afterward; the test script itself was deleted; the temporary server was stopped. One cleanup bug in the *test script itself* (not the application) left 6 leftover `User` documents (`e2e.admin.*`, `e2e.teacher.*`, `e2e.parent.*`) when a `finally` block referenced a variable outside its scope and crashed before finishing cleanup — this was caught, the leftover documents were found and deleted by a direct follow-up query, and is disclosed here rather than silently fixed and hidden.

---

## Executed tests (real HTTP, real DB) — 32 of 32 PASS

| TEST ID | MODULE | PRECONDITION | ACTION | EXPECTED | ACTUAL | PASS/FAIL | EVIDENCE |
|---|---|---|---|---|---|---|---|
| AUTH-01 | Auth | Real SUPER_ADMIN account exists | `POST /auth/login` correct credentials | 200 + session cookie | `status=200`, cookie set | PASS | — |
| AUTH-02 | Auth | Same account | `POST /auth/login` wrong password | 401/400 rejected | `status=401` | PASS | — |
| AUTH-03 | Auth | No login performed | `GET /students` with zero auth | 401 | `status=401` | PASS | — |
| AUTH-04 | Auth | Forged/garbage cookie value | `GET /students` with invalid cookie | 401/400 | `status=401` | PASS | — |
| AUTH-05 | Auth / Students | Logged in as PARENT | `GET /students` (admin-only) as PARENT | 403 | `status=403` | PASS | — |
| STU-01 | Students | Logged in as admin | `POST /students` empty body | 400 | `status=400` | PASS | — |
| STU-02 | Students | Logged in as admin | `POST /students` malformed email | 400 | `status=400` | PASS | — |
| STU-03 | Students | Valid class/section/session | `POST /students` valid data | 201, user+profile+enrollment | `status=201` | PASS | — |
| STU-04 | Students | Student created in STU-03 | `GET /students/:id` fresh request | 200, rollNumber matches | matched | PASS | — |
| STU-05 | Students | Student from STU-03 | `PATCH rollNumber`, re-fetch + check `StudentEnrollment` **directly in the DB** | Both Profile AND Enrollment show new roll | `profileRoll=E2E-EDITED-...`, `enrollmentRoll=E2E-EDITED-...` (both matched) | PASS | Confirms this session's rollNumber↔enrollment sync fix holds under live test |
| STU-06 | Students | Roll number already used in same class+section | `POST /students` with that same roll number | 400/409 | `status=409`, "already assigned for this class/section/session" | PASS | — |
| STU-07 | Students | Logged in as TEACHER | `POST /students` as TEACHER | 403 | `status=403` | PASS | — |
| STU-08 | Students | Student exists | `PATCH` with a field outside the allowed list | 400, not a 500 crash | `status=400`, "No admin-editable fields provided" | PASS | — |
| STU-09 | Students | Student exists | `DELETE /students/:id`, then `GET` same id | Delete succeeds, GET-after is 404 | `delStatus=200`, `getAfterStatus=404` | PASS | — |
| ATT-01 | Teacher Attendance | `weekendDays` includes SAT | `POST /teacher-attendance/mark` for a Saturday | 400 rejected | `status=400`, "weekly off day" | PASS | Confirms this session's weekend-blocking fix, with a NON-Sunday day, proving it isn't hardcoded |
| ATT-02 | Teacher Attendance | Same config | `POST .../mark` for an ordinary Wednesday | 200/201 succeeds | `status=200` | PASS | Confirms the fix has no false-positive side effect |
| ATT-03 | Teacher Attendance | — | `POST .../mark` empty body | 400 | `status=400` | PASS | — |
| ATT-04 | Teacher Attendance | Logged in as TEACHER | `POST .../mark` as TEACHER (admin-only) | 403 | `status=403` | PASS | — |
| LVE-01 | Leave Request | Logged in as TEACHER | `POST /leave-requests/apply` valid range | 201, PENDING | `status=201` | PASS | — |
| LVE-02 | Leave Request | Pending leave exists | `PATCH .../review` by the SAME teacher | 403 (admin-only) | `status=403` | PASS | — |
| LVE-03 | Leave Request → Teacher Attendance | Pending leave | `PATCH .../review {APPROVED}`, then query `TeacherAttendance` **directly in the DB** | Approval succeeds AND LEAVE attendance records exist | `approveStatus=200`, `leaveAttendanceRecords=4` | PASS | Confirms this session's leave→attendance sync fix holds under live test |
| LVE-04 | Leave Request | Leave already approved | `PATCH .../review` again (duplicate submission) | 400 rejected | `status=400`, "already reviewed" | PASS | Duplicate-submission protection confirmed |
| RES-01 | Results | Exam has a real Subject reference | `POST /results/enter` sending the subject's **NAME** (the exact pre-fix bug shape) | 400 rejected | `status=400`, "Subject ... does not belong to this exam" | PASS | **Directly reproduces and confirms the bug that existed before this session's fix was real** |
| RES-02 | Results | Same exam/student | `POST /results/enter` sending the subject's **ID** (the fixed shape) | 200 success | `status=200` | PASS | Confirms the backend contract the frontend fix now targets is correct |
| RES-03 | Results | Exam subject has `maxMarks=100` | `POST /results/enter` with `marksObtained=9999` | Rejected, not silently accepted | `status=400`, "Invalid marks ... (max 100)" | PASS | Server-side mark-range validation confirmed present |
| RES-04 | Results | Logged in as PARENT | `POST /results/enter` as PARENT | 403 | `status=403` | PASS | — |
| PROM-01 | Promotion | Class 5 has enrolled students | `GET /promotions/result` | 200, per-student percentage+status | `status=200`, 6 students returned | PASS | — |
| PROM-02 | Promotion | — | `POST /promotions/bulk-promote` with an invalid `result` enum, called directly (bypassing the frontend's own dropdown) | 400 rejected | `status=400` | PASS | Confirms server-side enum validation does not rely on the frontend to constrain input |
| FEE-01 | Fee Structure | Admin, valid class+session | `POST /fee-structures` valid scope | 201 | `status=201` | PASS | — |
| FEE-02 | Student Fee | Structure exists for Class 5 | `POST /student-fees/bulk-assign` | 201, assigns active students | `status=201`, `assigned=5`, `skipped=1` | PASS | — |
| FEE-03 | Fee Structure | StudentFee docs reference this structure | `DELETE /fee-structures/:id` while dependents exist | Blocked, not silently orphaning references | `status=400`, "Cannot delete — already assigned to students" | PASS | Related-data-dependency protection confirmed |
| FEE-04 | Fee Structure | Identical scope already exists | `POST /fee-structures` with the SAME scope again | 400/409 duplicate rejected | `firstStatus=201`, `secondStatus=400` | PASS | — |

**32 executed, 32 PASS, 0 FAIL.**

---

## BLOCKED — cannot execute in this environment

Per your own instruction, these are listed as BLOCKED, not silently skipped and not converted to PASS.

| TEST ID | MODULE | ACTION | REASON BLOCKED |
|---|---|---|---|
| UI-PROM-01 | Promotion | Open `/admin/promotions` in a browser, select a class/session, observe whether the page renders without the "Maximum update depth exceeded" crash this session's fix was meant to resolve | No browser/computer-use tool available in this environment |
| UI-RES-01 | Results | Open `/admin/results`, select class+exam, enter a mark for a real student through the actual form UI, click Save, observe success | No browser available — RES-01/RES-02 above prove the *backend contract* is correct, but do not prove the *rewritten frontend JS* actually produces the fixed payload shape when a real user interacts with the real form |
| UI-RES-02 | Results | Reload the results page after saving, observe that previously-entered marks pre-fill correctly | No browser available |
| UI-STU-01 | Students | Observe the Students table visually update after STU-03's create, without a manual refresh | No browser available — STU-04 proves the data persisted server-side; it does not prove the React Query cache invalidation actually re-renders the table on screen |
| UI-ATT-01 | Attendance | Click through the admin attendance-marking calendar UI and observe a Saturday rendered as disabled/non-clickable | No browser available — ATT-01 proves the server rejects it; the UI may or may not also visually disable it, which was never implemented as a UI affordance this session (noted as a possible follow-up, not done) |
| UI-NAV-ALL | All modules | "Navigate to the module" via sidebar click, as a real user would | No browser available for any module |
| UI-EMPTY-ALL | All modules | Observe empty-state illustrations/messages render correctly | No browser available |
| UI-LOADING-ALL | All modules | Observe loading spinners/skeletons render and clear correctly | No browser available |
| AUTH-EXPIRED-01 | Auth | Let a real session cookie actually expire (wait out its TTL) and confirm the app redirects to login | Not practically executable without knowing/controlling the exact session TTL and waiting it out; AUTH-04 above (garbage/forged cookie) is the closest equivalent that could be tested, and was |
| CMS-ALL | All 11 CMS modules, Chat, Tasks, Assessments, Exports, Dashboard, Tables | Any runtime test at all | Not attempted this pass — scope was limited to the high-stakes modules carried over from the prior audit/trace passes; these remain NOT VERIFIED, not BLOCKED (BLOCKED means "tried and couldn't," these were simply not attempted yet) |

---

## What this run does and does not prove

**Proves, with real evidence:**
- Every backend fix made earlier this session that was re-tested here (rollNumber↔enrollment sync, weekend-day blocking, leave→attendance sync, the Result subject-ID contract, fee-structure delete/duplicate protection) **still works correctly against the real database**, including under adversarial conditions this pass added that weren't tested before (wrong role, forged cookie, duplicate submission, exceeding max marks, direct API calls bypassing frontend constraints).
- Core authorization (role-gating) is enforced consistently at the API layer across every module tested — a PARENT or wrong-role TEACHER cannot perform admin actions by calling the API directly, regardless of what the UI shows or hides.
- Input validation rejects empty bodies, malformed email, out-of-range marks, and invalid enum values server-side, not just client-side.

**Does NOT prove:**
- That the Promotion page's infinite-loop fix actually stops the loop when rendered. This is the single most important unresolved item from the previous audit, and it remains unresolved — it is a pure React-rendering bug that no API-level test can exercise.
- That the Results admin page's rewritten JavaScript actually sends the fixed payload shape when a real user clicks through the real form, as opposed to the shape I reasoned it would send by reading the code.
- Anything about the ~20 modules never traced in any pass (CMS, Chat, Tasks, Assessments, Exports, Dashboard, Tables, Salary's own CRUD, Final Result's core logic, Academic Sessions CRUD, Classes/Sections CRUD, Subjects/Programs, Period Slots, Timetable CRUD, User Management's role-change-to-TEACHER re-verification).

**Bottom line: 32/32 API-level tests passed with zero failures and zero bugs found in this specific pass.** That is a genuinely good result and real evidence the backend is solid where it was tested. It is not a substitute for the browser-level verification this report could not perform, and I am not presenting it as one.
