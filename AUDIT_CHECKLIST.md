# School ERP — Complete Feature Audit Checklist

**Purpose:** End-to-end QA inventory of every module. Nothing here has been verified as part of *this* audit pass yet — every item starts at **Status: NOT CHECKED**, regardless of any prior ad-hoc fixes made in earlier work sessions. This file is the tracking artifact; verification happens in a separate, controlled pass per module.

**How to read each entry:** Module → Page(s) → Route(s) → API endpoint(s) → HTTP method → Role(s) → DB model → Create/Read/Update/Delete flow → Validation → Authorization → Error handling → Empty state → Loading state → Pagination/filter/search → Related modules → Status.

---

## 1. Authentication & Session

- **Module:** Auth
- **Page:** `/login`, `/register`
- **Route file:** `authRoutes.js`
- **API endpoint(s):** `/api/v1/auth/login`, `/auth/register`, `/auth/logout`, `/auth/me` (profile check), `/auth/create-super-admin`
- **HTTP method:** POST, POST, POST, GET, POST
- **Role(s):** Public (login/register/create-super-admin), Any authenticated (logout/me)
- **DB model:** `User`
- **Create flow:** Register → NOT CHECKED
- **Read flow:** Get current session/profile → NOT CHECKED
- **Update flow:** N/A here (see User Management)
- **Delete flow:** N/A
- **Validation:** Email format, password strength, duplicate email → NOT CHECKED
- **Authorization:** Cookie/session based, role embedded in session → NOT CHECKED
- **Error handling:** Wrong password, inactive account, nonexistent user → NOT CHECKED
- **Empty state:** N/A
- **Loading state:** Login button pending state → NOT CHECKED
- **Pagination/filter/search:** N/A
- **Related modules:** User Management, all role-gated pages
- **Status: NOT CHECKED**

---

## 2. User Management (Admin)

- **Module:** User Management
- **Page:** `/admin/users`
- **Route file:** `userManagementRoutes.js`
- **API endpoint(s):** `GET/POST /user-management`, `PATCH /user-management/:id/role`, `PATCH /user-management/:id/status`, `PATCH /user-management/:id/core-info`, `DELETE /user-management/:id`
- **HTTP method:** GET, POST, PATCH, PATCH, PATCH, DELETE
- **Role(s):** SUPER_ADMIN (role change), ADMIN/SUPER_ADMIN (others)
- **DB model:** `User`, side-effects on `TeacherProfile`
- **Create flow:** Create user with role → NOT CHECKED
- **Read flow:** List/search/paginate users → NOT CHECKED
- **Update flow:** Change role (auto-creates TeacherProfile for TEACHER, blocks STUDENT), change status, edit core info → NOT CHECKED (fixed earlier this session for TEACHER path, but not re-verified under this formal pass)
- **Delete flow:** Delete user → NOT CHECKED
- **Validation:** Role enum, SUPER_ADMIN immutability → NOT CHECKED
- **Authorization:** Role-gated per endpoint → NOT CHECKED
- **Error handling:** Duplicate email, invalid role transition → NOT CHECKED
- **Empty state:** No users found → NOT CHECKED
- **Loading state:** NOT CHECKED
- **Pagination/filter/search:** `page`, `limit`, `search`, `role` query params → NOT CHECKED
- **Related modules:** Teachers, Students, Accountant access, Auth
- **Status: NOT CHECKED**

---

## 3. School Settings

- **Module:** School Configuration
- **Page:** `/admin/school`
- **Route file:** `schoolRoutes.js`
- **API endpoint(s):** `GET/POST/PATCH /school`, `GET /school/public`, `GET/PATCH /school/metadata`
- **HTTP method:** GET, POST, PATCH, GET, GET, PATCH
- **Role(s):** SUPER_ADMIN/ADMIN/PRINCIPAL (read), SUPER_ADMIN (create), SUPER_ADMIN/ADMIN (update)
- **DB model:** `School`
- **Create flow:** First-time school config creation → NOT CHECKED
- **Read flow:** Load existing config → NOT CHECKED
- **Update flow:** Name, address, weekendDays, academic calendar start month, currency, timezone → NOT CHECKED
- **Delete flow:** N/A (single document)
- **Validation:** Required name, weekendDays enum values → NOT CHECKED
- **Authorization:** Role-gated → NOT CHECKED
- **Error handling:** NOT CHECKED
- **Empty state:** "Not configured yet" chip → NOT CHECKED
- **Loading state:** Spinner → NOT CHECKED
- **Pagination/filter/search:** N/A (single doc)
- **Related modules:** Attendance (weekendDays), Salary (weekendDays), Academic Sessions
- **Status: NOT CHECKED**

---

## 4. Academic Sessions

- **Module:** Academic Sessions
- **Page:** `/admin/academic-sessions`
- **Route file:** `academicSessionRoutes.js`
- **API endpoint(s):** full CRUD under `/academic-sessions`
- **HTTP method:** GET, POST, PATCH, DELETE
- **Role(s):** NOT CHECKED (need to re-confirm exact list)
- **DB model:** `AcademicSession`
- **Create/Read/Update/Delete:** NOT CHECKED
- **Validation:** Date range, uniqueness of `code` per school, `isActive` single-session constraint → NOT CHECKED
- **Authorization:** NOT CHECKED
- **Error handling:** NOT CHECKED
- **Empty state:** NOT CHECKED
- **Loading state:** NOT CHECKED
- **Pagination/filter/search:** NOT CHECKED
- **Related modules:** Students, Enrollment, Fee Structure, Exam, Promotion, Salary, Holiday — this is the most heavily cross-referenced model in the system
- **Status: NOT CHECKED**

---

## 5. Classes

- **Module:** Classes
- **Page:** `/admin/classes`
- **Route file:** `classRoutes.js` (and legacy `schoolClass.routes.js` — **two separate Class-like models exist: `Class` and `SchoolClass`; their relationship/overlap is NOT CHECKED and is a flagged risk**)
- **API endpoint(s):** `GET/POST /classes`, `GET/PATCH /classes/:id`, `DELETE /classes/:id`
- **HTTP method:** GET, POST, GET, PATCH, DELETE
- **Role(s):** SUPER_ADMIN/ADMIN/PRINCIPAL (write), + TEACHER (read)
- **DB model:** `Class` (and separately `SchoolClass` — purpose/usage NOT CHECKED)
- **Create flow:** New class, `hasSections` toggle → NOT CHECKED
- **Read flow:** List all classes → NOT CHECKED
- **Update flow:** Rename, toggle hasSections (with section-count guard) → NOT CHECKED
- **Delete flow:** Delete class — cascading effect on Sections/Enrollments/Fees/Exams NOT CHECKED
- **Validation:** `school` required (known historical gap, patched by backfill this session — not re-verified under formal pass), hasSections/section-count consistency → NOT CHECKED
- **Authorization:** NOT CHECKED
- **Error handling:** NOT CHECKED
- **Empty state:** NOT CHECKED
- **Loading state:** NOT CHECKED
- **Pagination/filter/search:** None currently (full list only) → NOT CHECKED
- **Related modules:** Sections, Students, Enrollment, Fee Structure, Exam, Teacher Assignment, Timetable, Promotion — core dependency for nearly every other module
- **Status: NOT CHECKED**

---

## 6. Sections

- **Module:** Sections
- **Page:** `/admin/sections`
- **Route file:** `sectionRoutes.js`
- **API endpoint(s):** `GET/POST /sections`, `GET /sections/class/:classId`, `GET/PATCH/DELETE /sections/:id`
- **HTTP method:** GET, POST, GET, GET, PATCH, DELETE
- **Role(s):** SUPER_ADMIN/ADMIN/PRINCIPAL (write), +TEACHER (read)
- **DB model:** `Section`
- **Create flow:** Requires `Class.hasSections = true` → NOT CHECKED
- **Read flow:** By class → NOT CHECKED
- **Update flow:** Rename, capacity, sectionTeacher → NOT CHECKED
- **Delete flow:** Effect on existing enrollments pointing to this section → NOT CHECKED
- **Validation:** Capacity bounds, class-hasSections gate → NOT CHECKED
- **Authorization:** NOT CHECKED
- **Error handling:** NOT CHECKED
- **Empty state:** "This class does not have sections" → NOT CHECKED
- **Loading state:** NOT CHECKED
- **Pagination/filter/search:** N/A
- **Related modules:** Classes, Students, Enrollment, Fee Structure, Teacher Assignment, Timetable
- **Status: NOT CHECKED**

---

## 7. Students — Profile & Lifecycle

- **Module:** Students
- **Page:** `/admin/students`
- **Route files:** `studentRoutes.js`, `studentLifecycleRoutes.js` (purpose/overlap with studentRoutes NOT CHECKED)
- **API endpoint(s):** `POST /students` (create), `PATCH /students/:studentId` (admin update), `GET /students` (list, paginated), `GET /students/:id`, `GET /students/class/:classId`, `DELETE /students/:id`, `PATCH /students/:id/left`, `.../reactivate`, `.../verify`, `.../unverify`, document upload/delete endpoints, `/students/my-profile`, credentials endpoint
- **HTTP method:** mixed GET/POST/PATCH/DELETE
- **Role(s):** SUPER_ADMIN/ADMIN/PRINCIPAL (admin ops), STUDENT (self-service), TEACHER (class-scoped read)
- **DB model:** `StudentProfile`, `StudentEnrollment`, `User`, `Document`
- **Create flow:** Create user + profile + enrollment number + currentEnrollment sync → NOT CHECKED (previously tested ad-hoc, not under this formal pass)
- **Read flow:** List/search/paginate, by class, by id, self → NOT CHECKED
- **Update flow:** Admin edit (rollNumber↔enrollment sync fixed earlier, not re-verified formally), self-edit restricted field set → NOT CHECKED
- **Delete flow:** Hard delete — cascading effect on Enrollment/Fee/Result/Attendance NOT CHECKED
- **Validation:** Required fields, class/program XOR, phone/aadhaar/pan regex, roll number uniqueness scope → NOT CHECKED
- **Authorization:** Self vs admin field restrictions (`SELF_EDITABLE_FIELDS` vs `ADMIN_ONLY_FIELDS`) → NOT CHECKED
- **Error handling:** Duplicate roll number (409), invalid class, missing parent → NOT CHECKED
- **Empty state:** "No students found" → NOT CHECKED
- **Loading state:** NOT CHECKED
- **Pagination/filter/search:** `page/limit/search/classId/status/institutionType` → NOT CHECKED
- **Related modules:** Enrollment, Promotion, Fee, Attendance, Exam/Result, Final Result, Parent linkage
- **Status: NOT CHECKED**

---

## 8. Student Enrollment

- **Module:** Enrollment
- **Page:** `/admin/student-enrollments`
- **Route file:** `studentEnrollmentRoutes.js`
- **API endpoint(s):** `GET/POST /enrollments` (paginated+search, added this session), `GET /enrollments/student/:studentId`, `GET/PATCH/DELETE /enrollments/:id`, status-change, transfer
- **HTTP method:** GET, POST, GET, GET/PATCH/DELETE, PATCH, PATCH
- **Role(s):** SUPER_ADMIN/ADMIN/PRINCIPAL/ACCOUNTANT (varies by endpoint — exact per-route list NOT CHECKED)
- **DB model:** `StudentEnrollment`
- **Create flow:** Manual enrollment creation (outside the student-create or promotion flows) → NOT CHECKED
- **Read flow:** List with pagination/search (new this session) → NOT CHECKED under formal pass
- **Update flow:** Non-structural field edits, status change, transfer (class/section change within same enrollment) → NOT CHECKED
- **Delete flow:** Effect on StudentProfile.currentEnrollment if the deleted one was current → NOT CHECKED
- **Validation:** Roll number uniqueness (class+section+session or program+semester+session), duplicate enrollment per session → NOT CHECKED
- **Authorization:** NOT CHECKED
- **Error handling:** Duplicate key messages → NOT CHECKED
- **Empty state:** NOT CHECKED
- **Loading state:** NOT CHECKED
- **Pagination/filter/search:** Added this session (page/limit/search/academicSession/class/section/status) — NOT CHECKED under formal pass
- **Related modules:** Students, Promotion, Fee (enrollment-scoped), Attendance, Exam/Result eligibility
- **Status: NOT CHECKED**

---

## 9. Promotion

- **Module:** Promotion
- **Page:** `/admin/promotions`
- **Route file:** `promotionRoutes.js`
- **API endpoint(s):** `GET /promotions/class/:classId/students`, `GET /promotions/result`, `POST /promotions/bulk-promote`, `GET /promotions/my-history`, `GET /promotions/student/:id/history`
- **HTTP method:** GET, GET, POST, GET, GET
- **Role(s):** SUPER_ADMIN/ADMIN/PRINCIPAL
- **DB model:** `StudentEnrollment`, `AcademicHistory`, reads `Result`
- **Create flow:** Bulk promote creates new enrollments per selected result (PROMOTED/CONDITIONAL/HOLD_BACK/FAILED/GRADUATED/LEFT) → NOT CHECKED under formal pass (fixed infinite-loop + result-linking bug this session, needs re-verification)
- **Read flow:** Eligible students, linked exam result (pass/fail) → NOT CHECKED
- **Update flow:** N/A (append-only history)
- **Delete flow:** N/A
- **Validation:** enrollmentId must match from-class/session, target class required for class-change results → NOT CHECKED
- **Authorization:** NOT CHECKED
- **Error handling:** Duplicate promotion rejection → NOT CHECKED
- **Empty state:** No students, no sessions, no classes warnings → NOT CHECKED
- **Loading state:** NOT CHECKED
- **Pagination/filter/search:** N/A (single class/session scope)
- **Related modules:** Enrollment, Students, Result (exam pass/fail → default decision), Academic History
- **Status: NOT CHECKED**

---

## 10. Teachers — Profile

- **Module:** Teachers
- **Page:** `/admin/teachers`, `/portal/profile` (self)
- **Route file:** `teacherRoutes.js`
- **API endpoint(s):** `GET /teachers` (list), `GET/PATCH /teachers/:teacherId`, self-service `my-profile` GET/PATCH, document upload/delete (admin + self), photo upload
- **HTTP method:** mixed
- **Role(s):** SUPER_ADMIN/ADMIN/PRINCIPAL/ACCOUNTANT (list — ACCOUNTANT added this session), TEACHER (self)
- **DB model:** `TeacherProfile`, `User`, `Document`
- **Create flow:** Admin create-teacher (full form) vs role-change auto-create (minimal profile, added this session) → NOT CHECKED under formal pass
- **Read flow:** List, by id, self → NOT CHECKED
- **Update flow:** Admin edit, self edit (restricted fields) → NOT CHECKED
- **Delete flow:** NOT CHECKED
- **Validation:** Create-mode requires name/email/password; update-mode format-only validation → NOT CHECKED
- **Authorization:** NOT CHECKED
- **Error handling:** NOT CHECKED
- **Empty state:** NOT CHECKED
- **Loading state:** NOT CHECKED
- **Pagination/filter/search:** None currently on the list endpoint → NOT CHECKED
- **Related modules:** Teacher Assignment, Salary, Attendance, Leave
- **Status: NOT CHECKED**

---

## 11. Teacher Assignment

- **Module:** Teacher Assignment
- **Page:** `/admin/teacher-assignments`
- **Route file:** `teacherAssignmentRoutes.js`
- **API endpoint(s):** `POST /teacher-assignments`, `GET /teacher-assignments/my-assignments`, `GET /teacher-assignments` (all), `PATCH/DELETE /teacher-assignments/:id`
- **HTTP method:** POST, GET, GET, PATCH, DELETE
- **Role(s):** SUPER_ADMIN/ADMIN/PRINCIPAL (write), TEACHER (own)
- **DB model:** `TeacherAssignment`
- **Create flow:** Assign teacher to class/section+subject or program/semester+subject, class-teacher flag → NOT CHECKED under formal pass (fixed "school field missing" crash + subject-dropdown this session)
- **Read flow:** All assignments, own assignments → NOT CHECKED
- **Update flow:** Change subject/class-teacher flag → NOT CHECKED
- **Delete flow:** Demotes class-teacher flag correctly on removal? → NOT CHECKED
- **Validation:** Duplicate assignment (same teacher+class+section+session+subject), class/session school-match → NOT CHECKED
- **Authorization:** NOT CHECKED
- **Error handling:** NOT CHECKED
- **Empty state:** NOT CHECKED
- **Loading state:** NOT CHECKED
- **Pagination/filter/search:** Search box exists client-side only (not server-paginated) → NOT CHECKED
- **Related modules:** Teachers, Classes, Sections, Subjects, Timetable, Final Result authorization
- **Status: NOT CHECKED**

---

## 12. Subjects & Programs (catalog)

- **Module:** Subjects / Programs
- **Page:** `/admin/subjects`, `/admin/programs`
- **Route files:** `subjectRoutes.js`, `programRoutes.js`
- **API endpoint(s):** Standard CRUD on both
- **HTTP method:** GET/POST/PATCH/DELETE
- **Role(s):** NOT CHECKED
- **DB model:** `Subject`, `Program`
- **Create/Read/Update/Delete:** NOT CHECKED
- **Validation:** Uniqueness of code/name → NOT CHECKED
- **Authorization:** NOT CHECKED
- **Error handling:** NOT CHECKED
- **Empty state:** NOT CHECKED
- **Loading state:** NOT CHECKED
- **Pagination/filter/search:** NOT CHECKED
- **Related modules:** Exam, Result, Timetable, Teacher Assignment, Final Result
- **Status: NOT CHECKED**

---

## 13. Student Attendance

- **Module:** Attendance (Student)
- **Page:** `/admin/attendance`, `/portal/mark-class-attendance` (teacher), `/portal/attendance` (student)
- **Route file:** `attendanceRoutes.js`
- **API endpoint(s):** `POST /attendance/mark`, `PATCH /attendance/update`, `GET /attendance/class/:classId`, `GET /attendance/class/:classId/report`, `GET /attendance/my-attendance`, `GET /attendance/student/:id`
- **HTTP method:** POST, PATCH, GET, GET, GET, GET
- **Role(s):** TEACHER (mark), SUPER_ADMIN/ADMIN/PRINCIPAL (update/report), STUDENT (own)
- **DB model:** `Attendance`
- **Create flow:** Mark attendance for a date — holiday-blocked, weekend-blocked (fixed this session) → NOT CHECKED under formal pass
- **Read flow:** Class report (holiday/weekend auto-filled), own attendance → NOT CHECKED
- **Update flow:** Edit existing day's records → NOT CHECKED
- **Delete flow:** N/A (no delete endpoint apparent)
- **Validation:** Duplicate date-per-class block, enrollment resolution per record → NOT CHECKED
- **Authorization:** Teacher must be assigned to the class → NOT CHECKED
- **Error handling:** Holiday/weekend rejection messages → NOT CHECKED
- **Empty state:** NOT CHECKED
- **Loading state:** NOT CHECKED
- **Pagination/filter/search:** Month-based, not paginated → NOT CHECKED
- **Related modules:** Holiday, School.weekendDays, Enrollment, Salary (indirectly via teacher attendance, not student)
- **Status: NOT CHECKED**

---

## 14. Teacher Attendance

- **Module:** Attendance (Teacher/Staff)
- **Page:** `/admin/teacher-attendance`
- **Route file:** `teacherAttendanceRoutes.js`
- **API endpoint(s):** `POST /teacher-attendance/mark`, `GET /teacher-attendance`
- **HTTP method:** POST, GET
- **Role(s):** SUPER_ADMIN/ADMIN/PRINCIPAL (mark), +TEACHER/ACCOUNTANT (read, ACCOUNTANT added this session)
- **DB model:** `TeacherAttendance`
- **Create flow:** Bulk mark for a date — holiday/weekend blocked (fixed this session) → NOT CHECKED under formal pass
- **Read flow:** Month view with holiday/weekend auto-fill → NOT CHECKED
- **Update flow:** Upsert via mark endpoint → NOT CHECKED
- **Delete flow:** N/A
- **Validation:** Teacher-role check on target ids → NOT CHECKED
- **Authorization:** NOT CHECKED
- **Error handling:** Holiday/weekend rejection → NOT CHECKED
- **Empty state:** NOT CHECKED
- **Loading state:** NOT CHECKED
- **Pagination/filter/search:** Month/year params → NOT CHECKED
- **Related modules:** Holiday, School.weekendDays, Leave Request (auto-writes LEAVE status, fixed this session), Salary (direct input to payroll calc)
- **Status: NOT CHECKED**

---

## 15. Holidays

- **Module:** Holidays
- **Page:** `/admin/holidays`
- **Route file:** `holidayRoutes.js`
- **API endpoint(s):** `GET /holidays/check`, `GET /holidays/:year`, `POST /holidays`, `PATCH/DELETE /holidays/:id`
- **HTTP method:** GET, GET, POST, PATCH, DELETE
- **Role(s):** SUPER_ADMIN/ADMIN/PRINCIPAL (write), any authenticated (read — no role restriction on GET)
- **DB model:** `Holiday`
- **Create flow:** Single or multi-day holiday → NOT CHECKED
- **Read flow:** By year, active-only filter → NOT CHECKED
- **Update flow:** Toggle active, edit dates/title → NOT CHECKED
- **Delete flow:** NOT CHECKED
- **Validation:** Date range (endDate ≥ date), duplicate date per school → NOT CHECKED
- **Authorization:** Frontend hides write controls for ACCOUNTANT (fixed this session) — backend enforcement NOT CHECKED under this formal pass
- **Error handling:** NOT CHECKED
- **Empty state:** "No holidays added for {year}" → NOT CHECKED
- **Loading state:** NOT CHECKED
- **Pagination/filter/search:** Year selector only → NOT CHECKED
- **Related modules:** Attendance (student+teacher), Salary, Academic Session
- **Status: NOT CHECKED**

---

## 16. Timetable

- **Module:** Timetable
- **Page:** `/admin/timetable`, `/portal/timetable` (student+teacher)
- **Route file:** `timetableRoutes.js`
- **API endpoint(s):** `POST /timetable`, `GET /timetable/class/:classId`, `GET /timetable/my-timetable`, `GET /timetable/my-class-timetable`, delete
- **HTTP method:** POST, GET, GET, GET, DELETE
- **Role(s):** SUPER_ADMIN/ADMIN/PRINCIPAL (write), TEACHER/STUDENT (own read)
- **DB model:** `Timetable`
- **Create flow:** Per class+day+period, subject now dropdown-constrained (fixed this session), teacher double-booking override → NOT CHECKED under formal pass
- **Read flow:** By class, own (teacher), own class (student) → NOT CHECKED
- **Update flow:** No explicit update — delete+recreate pattern? → NOT CHECKED
- **Delete flow:** NOT CHECKED
- **Validation:** Unique class+day+period, teacher conflict detection → NOT CHECKED
- **Authorization:** NOT CHECKED
- **Error handling:** 409 conflict with `conflictType`/`conflictWith` payload → NOT CHECKED
- **Empty state:** NOT CHECKED
- **Loading state:** NOT CHECKED
- **Pagination/filter/search:** N/A (grid view)
- **Related modules:** Classes, Period Slots, Teachers, Subjects
- **Status: NOT CHECKED**

---

## 17. Period Slots

- **Module:** Period Slots
- **Page:** `/admin/period-slots`
- **Route file:** `periodSlotRoutes.js`
- **API endpoint(s):** CRUD
- **Role(s):** NOT CHECKED
- **DB model:** `PeriodSlot`
- **Create/Read/Update/Delete:** NOT CHECKED
- **Validation:** Time overlap, break vs teaching period → NOT CHECKED
- **Authorization:** NOT CHECKED
- **Error handling / Empty / Loading / Pagination:** NOT CHECKED
- **Related modules:** Timetable
- **Status: NOT CHECKED**

---

## 18. Fee Structure

- **Module:** Fee Structure
- **Page:** `/admin/fees/structures`
- **Route file:** `feeStructureRoutes.js`
- **API endpoint(s):** CRUD under `/fee-structures`
- **Role(s):** SUPER_ADMIN/ADMIN/ACCOUNTANT (varies)
- **DB model:** `FeeStructure`
- **Create flow:** School+session+class(+section) scoped, component list → NOT CHECKED under formal pass (heavily rebuilt + tested earlier this session, needs re-verification under this formal process)
- **Read flow:** List/filter by session/class/section → NOT CHECKED
- **Update flow:** Re-validates scope on change → NOT CHECKED
- **Delete flow:** Blocked if dependent StudentFee exists → NOT CHECKED
- **Validation:** Unique {school, academicSession, class, section}, class/session school-match, section-belongs-to-class → NOT CHECKED
- **Authorization:** NOT CHECKED
- **Error handling:** NOT CHECKED
- **Empty state:** NOT CHECKED
- **Loading state:** NOT CHECKED
- **Pagination/filter/search:** NOT CHECKED
- **Related modules:** Student Fee, Classes, Sections, Academic Sessions
- **Status: NOT CHECKED**

---

## 19. Student Fee (Assign / Collect / Dashboard / Due List)

- **Module:** Student Fee
- **Page:** `/admin/fees`, `/admin/fees/assign`, `/admin/fees/payments`, `/admin/fees/due-list`, `/admin/fees/dashboard`, `/admin/fees/students/[id]`, `/portal/fees`, `/portal/class-fees`
- **Route files:** `studentFeeRoutes.js`, `feePaymentRoutes.js`
- **API endpoint(s):** `assign`, `bulk-assign`, `/me`, `/by-student/:id`, `/:id` (get/component/custom-component), `class-summary`, `due-list`, `dashboard`, `my-class-summary`, payment `collect`
- **Role(s):** SUPER_ADMIN/ADMIN/ACCOUNTANT (most), TEACHER (class-summary read, own-class), STUDENT (`/me`)
- **DB model:** `StudentFee`, `FeePayment`
- **Create flow:** Single/bulk assign — enrollment-scoped matching, merge-into-existing-doc for a second applicable structure (built this session) → NOT CHECKED under formal pass
- **Read flow:** Dashboard, due list, class summary, self, by-student — session-preference fix applied this session → NOT CHECKED under formal pass
- **Update flow:** Component customization, waive, custom component add/remove → NOT CHECKED
- **Delete flow:** Custom component removal only → NOT CHECKED
- **Validation:** Enrollment must match structure's exact scope, duplicate assignment of same structure rejected → NOT CHECKED
- **Authorization:** NOT CHECKED
- **Error handling:** NOT CHECKED
- **Empty state:** NOT CHECKED
- **Loading state:** NOT CHECKED
- **Pagination/filter/search:** Due list has class/section/session/overdue filters → NOT CHECKED
- **Related modules:** Fee Structure, Enrollment, Classes/Sections, Academic Session, Fee Payment
- **Status: NOT CHECKED**

---

## 20. Fee Payment / Receipts

- **Module:** Fee Payment
- **Page:** Embedded in Student Fee Detail page
- **Route file:** `feePaymentRoutes.js`
- **API endpoint(s):** `POST /fee-payments/:studentFeeId/collect`, history endpoints
- **Role(s):** SUPER_ADMIN/ADMIN/ACCOUNTANT (collect), +TEACHER (some read)
- **DB model:** `FeePayment`
- **Create flow:** Collect payment against a component/installment, overpay rejection → NOT CHECKED under formal pass
- **Read flow:** Payment history, receipt download → NOT CHECKED
- **Update/Delete:** NOT CHECKED (likely none — payments are immutable records)
- **Validation:** Amount ≤ remaining due → NOT CHECKED
- **Authorization:** NOT CHECKED
- **Error handling:** NOT CHECKED
- **Empty state / Loading state:** NOT CHECKED
- **Pagination/filter/search:** NOT CHECKED
- **Related modules:** Student Fee, Export/Reports
- **Status: NOT CHECKED**

---

## 21. Exams

- **Module:** Exams
- **Page:** `/admin/exams`
- **Route file:** `examRoutes.js`
- **API endpoint(s):** CRUD
- **Role(s):** NOT CHECKED (likely SUPER_ADMIN/ADMIN/PRINCIPAL + TEACHER read)
- **DB model:** `Exam`
- **Create flow:** Class/program scoped, academicYear now dropdown-constrained to a real AcademicSession's code (fixed this session, was free-text before), subjects/components/weightage config, sibling/duplicate-category/code-uniqueness checks → NOT CHECKED under formal pass
- **Read flow:** List/filter by class/program/academicYear/category/status → NOT CHECKED
- **Update flow:** Locked once published? → NOT CHECKED
- **Delete flow:** NOT CHECKED
- **Validation:** Weightage sum, result-combination fields, duplicate category+period → NOT CHECKED
- **Authorization:** NOT CHECKED
- **Error handling:** NOT CHECKED
- **Empty state / Loading state:** NOT CHECKED
- **Pagination/filter/search:** NOT CHECKED
- **Related modules:** Results, Final Result, Promotion (result-linking), Classes, Programs, Subjects
- **Status: NOT CHECKED**

---

## 22. Results (per-exam marks entry)

- **Module:** Results
- **Page:** `/admin/results`, `/portal/teacher-results`, `/portal/assessments/[id]/submissions` (different feature, not to be confused), `/portal/results` (student)
- **Route file:** `resultRoutes.js`
- **API endpoint(s):** `POST /results/enter`, `POST /results/bulk`, `GET /results/my-results`, `GET /results/academic`, `GET /results/exam/:examId`, `GET /results/template/:examId`
- **Role(s):** TEACHER/SUPER_ADMIN/ADMIN/PRINCIPAL (enter), STUDENT (own)
- **DB model:** `Result`
- **Create flow:** Single/bulk entry — subject-ID mismatch bug fixed this session on the ADMIN page specifically (teacher-side page was already correct) → NOT CHECKED under formal pass
- **Read flow:** Class results for an exam, own results, academic (combined) view → NOT CHECKED
- **Update flow:** Re-enter overwrites via upsert → NOT CHECKED
- **Delete flow:** NOT CHECKED (likely none)
- **Validation:** Subject must belong to exam, status PRESENT/ABSENT, student-eligibility (current class OR historical enrollment match for the exam's year — extended this session) → NOT CHECKED under formal pass
- **Authorization:** Teacher must be assigned to the class → NOT CHECKED
- **Error handling:** "Subject does not belong to this exam", "Student does not belong to this class" → NOT CHECKED
- **Empty state / Loading state:** NOT CHECKED
- **Pagination/filter/search:** NOT CHECKED
- **Related modules:** Exams, Final Result, Promotion, Students
- **Status: NOT CHECKED**

---

## 23. Final Results

- **Module:** Final Results
- **Page:** `/admin/final-results`, `/admin/final-results/download`, `/portal/teacher-final-results`, `/portal/final-results` (student), `/portal/final-results/pdf`
- **Route file:** `finalResultRoutes.js`
- **API endpoint(s):** `generateFinalResults`, `generateSchoolFinalResult`, `getClassFinalResults`, `getMyFinalResults`, `publishFinalResults`, `getFinalResultById`
- **Role(s):** SUPER_ADMIN/ADMIN/PRINCIPAL/TEACHER (generate/view class), SUPER_ADMIN/ADMIN/PRINCIPAL (publish), STUDENT (own)
- **DB model:** `FinalResult`
- **Create flow:** Merges Half-Yearly + Annual exam results with exam-level weightage, active-student-only filter → NOT CHECKED under formal pass (one cosmetic `className section` populate bug noted, not fixed — harmless)
- **Read flow:** Class view, own, by id, PDF download → NOT CHECKED
- **Update flow:** Publish toggle → NOT CHECKED
- **Delete flow:** NOT CHECKED
- **Validation:** Both Half-Yearly and Annual results required, class XOR program → NOT CHECKED
- **Authorization:** NOT CHECKED
- **Error handling:** "Half Yearly result missing", etc. → NOT CHECKED
- **Empty state / Loading state:** NOT CHECKED
- **Pagination/filter/search:** NOT CHECKED
- **Related modules:** Exams, Results, Students, Promotion (indirectly — final pass/fail could inform promotion, not currently wired)
- **Status: NOT CHECKED**

---

## 24. Assessments (online quiz/test)

- **Module:** Assessments
- **Page:** `/admin` (none — teacher/admin create via portal?), `/portal/assessments`, `/portal/assessments/create`, `/portal/assessments/[id]/submissions`, `/portal/my-assessments`, `/portal/my-assessments/[id]/take`, `/portal/my-assessments/[id]/result`
- **Route file:** `assessmentRoutes.js`
- **API endpoint(s):** create, parse-file, my-assessments, my-class-assessments, submit, my-submission, by-id, submissions list, grade
- **Role(s):** TEACHER (create/grade), STUDENT (take/submit)
- **DB model:** `Assessment`, `Submission`
- **Create flow:** Manual or file-parsed question creation → NOT CHECKED
- **Read flow:** Teacher's own, student's class-assigned, by id → NOT CHECKED
- **Update flow:** Status change (publish?), grading → NOT CHECKED
- **Delete flow:** NOT CHECKED
- **Validation:** NOT CHECKED
- **Authorization:** NOT CHECKED
- **Error handling / Empty / Loading state:** NOT CHECKED
- **Pagination/filter/search:** NOT CHECKED
- **Related modules:** Classes, Students, Teachers — appears to be a separate system from Exam/Result (no cross-link verified)
- **Status: NOT CHECKED**

---

## 25. Salary / Payroll

- **Module:** Salary
- **Page:** `/admin/salary`, `/portal/salary` (teacher)
- **Route files:** `salaryRoutes.js`, `salaryAdjustmentRoutes.js`, `leaveQuotaRoutes.js`
- **API endpoint(s):** `structure` (set/get), `generate`, `:id/pay`, `history/:teacherId`, `my-salary`, salary-adjustments CRUD, leave-quota set/get
- **Role(s):** SUPER_ADMIN/ADMIN/PRINCIPAL (structure set), +ACCOUNTANT (generate/pay/history/adjustments — added this session), TEACHER (own)
- **DB model:** `SalaryStructure`, `MonthlySalary`, `SalaryAdjustment`, `LeaveQuota`
- **Create flow:** Set structure, generate monthly payroll (holiday/weekend/leave-aware — fixed this session), record payment, add adjustment → NOT CHECKED under formal pass
- **Read flow:** History, own salary → NOT CHECKED
- **Update flow:** Regenerate (locked once PAID) → NOT CHECKED
- **Delete flow:** NOT CHECKED
- **Validation:** No working days → reject, payment ≤ remaining due (against netSalary, not calculatedSalary) → NOT CHECKED
- **Authorization:** UI hides structure/quota controls for ACCOUNTANT (fixed this session); backend enforcement NOT CHECKED under this formal pass
- **Error handling:** NOT CHECKED
- **Empty state:** "No salary records yet" → NOT CHECKED
- **Loading state:** NOT CHECKED
- **Pagination/filter/search:** Teacher+year selectors only → NOT CHECKED
- **Related modules:** Teacher Attendance, Holiday, School.weekendDays, Leave Request
- **Status: NOT CHECKED**

---

## 26. Leave Requests

- **Module:** Leave Requests
- **Page:** `/admin/leave-requests`, `/portal/leave` (teacher)
- **Route file:** `leaveRequestRoutes.js`
- **API endpoint(s):** `apply`, `my-requests`, `GET /` (all), `:id/review`
- **Role(s):** TEACHER (apply/own), SUPER_ADMIN/ADMIN/PRINCIPAL (review)
- **DB model:** `LeaveRequest`
- **Create flow:** Apply with date range → NOT CHECKED
- **Read flow:** Own, all (optionally by status) → NOT CHECKED
- **Update flow:** Approve/reject with leaveType — now also writes TeacherAttendance LEAVE records (fixed this session) → NOT CHECKED under formal pass
- **Delete flow:** NOT CHECKED (likely none)
- **Validation:** Already-reviewed guard, leaveType required on approval → NOT CHECKED
- **Authorization:** NOT CHECKED
- **Error handling:** NOT CHECKED
- **Empty state / Loading state:** NOT CHECKED
- **Pagination/filter/search:** Status filter → NOT CHECKED
- **Related modules:** Leave Quota, Teacher Attendance, Salary
- **Status: NOT CHECKED**

---

## 27. Tasks (internal)

- **Module:** Tasks
- **Page:** `/admin/tasks`, `/admin/tasks/[id]`, `/portal/tasks`, `/portal/tasks/[id]`
- **Route file:** `taskRoutes.js`
- **API endpoint(s):** CRUD, `my-tasks`, status update, messages
- **Role(s):** SUPER_ADMIN/ADMIN/PRINCIPAL (create/list/stats), TEACHER (own/status/messages)
- **DB model:** `Task`, `TaskMessage`
- **Create/Read/Update/Delete:** NOT CHECKED
- **Validation:** NOT CHECKED
- **Authorization:** NOT CHECKED
- **Error handling / Empty / Loading state:** NOT CHECKED
- **Pagination/filter/search:** NOT CHECKED
- **Related modules:** Teachers
- **Status: NOT CHECKED**

---

## 28. Chat

- **Module:** Chat
- **Page:** `/admin/chat`, `/portal/chat`
- **Route file:** `chatRoutes.js`
- **API endpoint(s):** groups CRUD, member-options, media-toggle, messages get/send
- **Role(s):** SUPER_ADMIN/ADMIN/PRINCIPAL (create/manage groups), all roles (messages, with in-handler access checks)
- **DB model:** `ChatGroup`, `ChatMessage`
- **Create/Read/Update/Delete:** NOT CHECKED
- **Validation:** NOT CHECKED
- **Authorization:** In-handler membership checks — NOT CHECKED
- **Error handling / Empty / Loading state:** NOT CHECKED
- **Pagination/filter/search:** Message history pagination → NOT CHECKED
- **Related modules:** Users (all roles)
- **Status: NOT CHECKED**

---

## 29. Exports / Reports

- **Module:** Exports
- **Page:** Embedded in Salary page (Export Attendance / Export Salary buttons)
- **Route file:** `exportRoutes.js`
- **API endpoint(s):** NOT CHECKED (names not yet enumerated)
- **Role(s):** NOT CHECKED
- **DB model:** Reads `TeacherAttendance`, `MonthlySalary`
- **Create/Read/Update/Delete:** N/A (read-only export)
- **Validation / Authorization / Error handling:** NOT CHECKED
- **Empty / Loading state:** NOT CHECKED
- **Pagination/filter/search:** NOT CHECKED
- **Related modules:** Salary, Teacher Attendance
- **Status: NOT CHECKED**

---

## 30. Website CMS modules (bundled — all share the same risk profile: content management, low cross-dependency)

Each of the following has its own route file and admin page, full CRUD, and (for public-facing ones) a public-facing route with no auth. None have been checked.

| Module | Route file | Admin page | Public page |
|---|---|---|---|
| Announcements | `announcement.routes.js` | `/admin/announcements` | `/announcements/[slug]` (ticker/board) |
| News + News Sections | `news.routes.js`, `newssection.routes.js` | `/admin/news`, `/admin/news/news-sections` | `/news`, `/news/[slug]`, `/news/collections/[slug]` |
| Gallery + Gallery Images | `gallery.routes.js`, `galleryImage.routes.js` | `/admin/gallery` | `/gallery/[slug]` |
| Quotes + Quote Sections | `quote.routes.js`, `quoteSection.routes.js` | `/admin/quotes` | `/quotes`, `/quotes/[slug]` |
| Forms + Form Entries | `form.routes.js`, `formEntry.routes.js` | `/admin/forms`, `/admin/entries` | `/forms/[slug]`, `/forms/portal/[slug]`, `/forms/edit/[token]` |
| Contact Pages | `contactPage.routes.js` | `/admin/contact-pages` | `/contact/[slug]` |
| Custom Pages | `customPageRoutes.js` | `/admin/custom-pages` | `/[slug]` |
| Syllabus | `syllabus.routes.js` | `/admin/syllabus` | `/syllabus/[slug]` |
| Home Slider | `homeSliderRoutes.js` | `/admin/home-slider` | Homepage `/` |
| Navbar | `navbarRoutes.js` | `/admin/navbar` | Global site chrome |
| Footer | `footer.routes.js` | `/admin/footer` | Global site chrome |

- **Status (all rows above): NOT CHECKED**

---

## 31. Dashboard

- **Module:** Admin Dashboard
- **Page:** `/admin/dashboard`
- **Route file:** none dedicated — likely aggregates from multiple modules
- **API endpoint(s):** NOT CHECKED (which endpoints it actually calls is unverified)
- **Role(s):** NOT CHECKED
- **Related modules:** Potentially all — widget-level correctness NOT CHECKED
- **Status: NOT CHECKED**

---

## 32. Tables (custom admin tables feature)

- **Module:** Tables
- **Page:** `/admin/tables`, `/admin/tables/[tableSlug]`
- **Route file:** NOT IDENTIFIED YET (likely under `form.routes.js`/`formEntry.routes.js` or its own — NOT CHECKED)
- **Status: NOT CHECKED**

---

## Cross-Cutting Concerns (apply to every module above — tracked once here, verified per-module)

- **Data isolation across scope (school/class/section):** This app is currently single-tenant (one `School` document), but `school`-scoped fields exist on many models (`Class`, `AcademicSession`, `FeeStructure`, etc.) — whether any code path could leak across a hypothetical second school, or across class/section boundaries within the one school, is NOT CHECKED module-by-module.
- **Duplicate submission / double-click protection:** NOT CHECKED anywhere — no module has been verified to disable a submit button during a pending mutation consistently.
- **Race conditions on concurrent writes** (e.g., two admins promoting the same student simultaneously): NOT CHECKED.
- **Session/role change mid-session** (e.g., a user's role is changed while they have an active browser session): NOT CHECKED.
- **CSRF/XSS on rich-text or file-upload fields** (News, Announcements, Custom Pages, Forms): NOT CHECKED.
- **File upload validation** (type/size limits) across all document/photo/image upload endpoints: NOT CHECKED.

---

## Known findings from prior ad-hoc work this session (NOT part of this formal audit — listed for cross-reference only, each still needs re-verification under this checklist's process)

- Fee Structure/StudentFee scoping rebuild — tested ad-hoc.
- Student rollNumber ↔ Enrollment desync — fixed ad-hoc.
- Teacher-assignment "school field missing" crash — fixed ad-hoc.
- Results page subject NAME vs ID mismatch (save always failed) — fixed ad-hoc.
- Promotion ↔ Result auto-linking + `getPromotionResult`'s `overallStatus` bug — fixed ad-hoc.
- Attendance/Salary weekend-day enforcement — fixed ad-hoc.
- Teacher leave → TeacherAttendance sync — fixed ad-hoc.
- Accountant role access (Salary/Holiday/Teacher list/Fee) — fixed ad-hoc.
- Role-change-to-TEACHER auto-provisioning TeacherProfile — fixed ad-hoc.
- Enrollment list pagination/search — added ad-hoc.
- Exam academicYear free-text → session-constrained dropdown — fixed ad-hoc.
- Promotions page infinite render loop (`Maximum update depth exceeded`) — fixed ad-hoc.
- **Still open / explicitly deferred:** Exam.academicYear → real `academicSession` reference (full schema migration, not done); 6 orphaned legacy Class documents (deletion blocked by safety policy); `SchoolClass` vs `Class` model overlap (never investigated); `studentLifecycleRoutes.js` vs `studentRoutes.js` overlap (never investigated); git commit (nothing in this entire session has been committed).

---

**Total modules enumerated: 32 (+ cross-cutting concerns).**
**Total marked NOT CHECKED: all of them — this file is the starting checklist, as requested. No verification work or code changes were performed as part of producing this document.**
