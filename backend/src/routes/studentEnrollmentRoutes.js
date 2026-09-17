const express = require("express");

const router = express.Router();

const authMiddleware = require("../middlewares/authMiddleware");
const allowRoles = require("../middlewares/roleMiddleware");

const {
  createEnrollment,
  getEnrollments,
  getStudentEnrollments,
  getEnrollmentById,
  getClassEnrollments,
  updateEnrollment,
  updateEnrollmentStatus,
  transferStudent,
  deleteEnrollment,
} = require("../controllers/studentEnrollmentController");

// =====================================================
// CREATE ENROLLMENT
// =====================================================

router.post(
  "/",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL"
  ),
  createEnrollment
);

// =====================================================
// GET ALL / FILTER
// =====================================================

router.get(
  "/",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL",
    "ACCOUNTANT",
    "TEACHER"
  ),
  getEnrollments
);

// =====================================================
// GET STUDENT ENROLLMENTS
// =====================================================

router.get(
  "/student/:studentId",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL",
    "TEACHER"
  ),
  getStudentEnrollments
);

// =====================================================
// GET CLASS ENROLLMENTS
// =====================================================

router.get(
  "/session/:sessionId/class/:classId",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL",
    "TEACHER"
  ),
  getClassEnrollments
);

// =====================================================
// GET SINGLE ENROLLMENT
// =====================================================

router.get(
  "/:id",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL",
    "TEACHER"
  ),
  getEnrollmentById
);

// =====================================================
// UPDATE ENROLLMENT
// =====================================================

router.patch(
  "/:id",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL"
  ),
  updateEnrollment
);

// =====================================================
// TRANSFER STUDENT
// =====================================================

router.patch(
  "/:id/transfer",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL"
  ),
  transferStudent
);

// =====================================================
// CHANGE STATUS
// =====================================================

router.patch(
  "/:id/status",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL"
  ),
  updateEnrollmentStatus
);

// =====================================================
// DELETE
// =====================================================

router.delete(
  "/:id",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN"
  ),
  deleteEnrollment
);

module.exports = router;