const express = require("express");
const router = express.Router();

const documentUpload = require("../middlewares/documentUpload");
const studentExcelUpload = require("../middlewares/studentExcelUpload");
const authMiddleware = require("../middlewares/authMiddleware");
const allowRoles = require("../middlewares/roleMiddleware");

const {
  createTeacher,
  getMyTeacherProfile,
  updateMyTeacherProfile,
  updateTeacherByAdmin,
  getAllTeachers,
  getTeacherById,
  uploadTeacherDocument,
  deleteTeacherDocument,
  getMyTeacherDocuments,
  uploadMyTeacherDocument,
  deleteMyTeacherDocument,
  uploadMyTeacherProfilePhoto,
} = require("../controllers/teacherController");

const { importTeachers } = require("../controllers/teacherImportController");
const { exportTeachers } = require("../controllers/teacherExportController");

const ADMIN_ROLES = ["SUPER_ADMIN", "ADMIN", "PRINCIPAL"];

// ======================================================
// CREATE TEACHER
// SUPER_ADMIN / ADMIN / PRINCIPAL
// ======================================================

router.post("/", authMiddleware, allowRoles(...ADMIN_ROLES), createTeacher);

// ======================================================
// GET MY PROFILE
// TEACHER ONLY
// ======================================================

router.get(
  "/my-profile",
  authMiddleware,
  allowRoles("TEACHER"),
  getMyTeacherProfile,
);

// ======================================================
// UPDATE MY PROFILE
// TEACHER ONLY
// ======================================================

router.patch(
  "/my-profile",
  authMiddleware,
  allowRoles("TEACHER"),
  updateMyTeacherProfile,
);

// ======================================================
// MY PROFILE PHOTO
// TEACHER ONLY
// ======================================================

router.post(
  "/me/profile-photo",
  authMiddleware,
  allowRoles("TEACHER"),
  documentUpload.single("file"),
  uploadMyTeacherProfilePhoto,
);

// ======================================================
// MY DOCUMENTS
// TEACHER ONLY
// FIX: was documentUpload.array("files", 5) with no type — every
// self-upload landed in otherDocuments regardless of what it was. Now
// single-file, and the body carries `documentType` (+ `documentName`
// for otherDocuments), matching the admin upload's shape exactly.
// ======================================================

router.get(
  "/my-profile/documents",
  authMiddleware,
  allowRoles("TEACHER"),
  getMyTeacherDocuments,
);

router.post(
  "/my-profile/documents",
  authMiddleware,
  allowRoles("TEACHER"),
  documentUpload.single("file"),
  uploadMyTeacherDocument,
);

// FIX: delete route now needs documentType in the path (same reasoning
// as the admin delete route) since a document can live in any slot, not
// just otherDocuments. :documentId is only required for the array-based
// types (degreeCertificates, experienceCertificates, otherDocuments).
router.delete(
  "/my-profile/documents/:documentType/:documentId",
  authMiddleware,
  allowRoles("TEACHER"),
  deleteMyTeacherDocument,
);

router.delete(
  "/my-profile/documents/:documentType",
  authMiddleware,
  allowRoles("TEACHER"),
  deleteMyTeacherDocument,
);

// ======================================================
// GET ALL TEACHERS
// SUPER_ADMIN / ADMIN / PRINCIPAL / ACCOUNTANT (read-only — the Salary
// page's teacher picker needs this list to even render for an accountant;
// without it the whole payroll screen was unusable for that role even
// after its own salary/generate/pay routes were opened up to them)
// ======================================================

router.get("/", authMiddleware, allowRoles(...ADMIN_ROLES, "ACCOUNTANT"), getAllTeachers);

// ======================================================
// IMPORT / EXPORT TEACHERS (EXCEL)
// SUPER_ADMIN / ADMIN / PRINCIPAL
// Placed before the "/:teacherId" routes below — "export" would
// otherwise be swallowed as a :teacherId param.
// ======================================================

router.post(
  "/import",
  authMiddleware,
  allowRoles(...ADMIN_ROLES),
  studentExcelUpload.single("file"),
  importTeachers,
);

router.get("/export", authMiddleware, allowRoles(...ADMIN_ROLES), exportTeachers);

// ======================================================
// GET TEACHER BY ID
// ======================================================

router.get(
  "/:teacherId",
  authMiddleware,
  allowRoles(...ADMIN_ROLES, "ACCOUNTANT"),
  getTeacherById,
);

// ======================================================
// UPDATE TEACHER
// SUPER_ADMIN / ADMIN / PRINCIPAL
// ======================================================

router.patch(
  "/:teacherId",
  authMiddleware,
  allowRoles(...ADMIN_ROLES),
  updateTeacherByAdmin,
);

// ======================================================
// UPLOAD TEACHER DOCUMENT
// SUPER_ADMIN / ADMIN / PRINCIPAL
// ======================================================

router.post(
  "/:teacherId/documents",
  authMiddleware,
  allowRoles(...ADMIN_ROLES),
  documentUpload.single("file"),
  uploadTeacherDocument,
);

// ======================================================
// DELETE TEACHER DOCUMENT
// SUPER_ADMIN / ADMIN / PRINCIPAL
// ======================================================

router.delete(
  "/:teacherId/documents/:documentType/:documentId",
  authMiddleware,
  allowRoles(...ADMIN_ROLES),
  deleteTeacherDocument,
);

router.delete(
  "/:teacherId/documents/:documentType",
  authMiddleware,
  allowRoles(...ADMIN_ROLES),
  deleteTeacherDocument,
);

module.exports = router;