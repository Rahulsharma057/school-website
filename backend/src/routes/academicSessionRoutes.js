const express = require("express");

const router = express.Router();

const authMiddleware = require("../middlewares/authMiddleware");
const allowRoles = require("../middlewares/roleMiddleware");

const {
  createAcademicSession,
  getAllAcademicSessions,
  getActiveAcademicSession,
  getAcademicSessionById,
  updateAcademicSession,
  activateAcademicSession,
  archiveAcademicSession,
  unarchiveAcademicSession,
  deleteAcademicSession,
} = require("../controllers/academicSessionController");

// =====================================================
// CREATE
// =====================================================

router.post(
  "/",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL"
  ),
  createAcademicSession
);

// =====================================================
// GET ALL
// ACCOUNTANT needs session read access — every fee screen's Academic
// Session dropdown (Assign Fee, Due List, Fee Structures) depends on it.
// =====================================================

router.get(
  "/",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL",
    "TEACHER",
    "ACCOUNTANT"
  ),
  getAllAcademicSessions
);

// =====================================================
// GET ACTIVE
// IMPORTANT: /active must come before /:id
// =====================================================

router.get(
  "/active",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL",
    "TEACHER",
    "ACCOUNTANT"
  ),
  getActiveAcademicSession
);

// =====================================================
// GET SINGLE
// =====================================================

router.get(
  "/:id",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL",
    "TEACHER",
    "ACCOUNTANT"
  ),
  getAcademicSessionById
);

// =====================================================
// UPDATE
// =====================================================

router.patch(
  "/:id",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL"
  ),
  updateAcademicSession
);

// =====================================================
// ACTIVATE
// =====================================================

router.patch(
  "/:id/activate",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL"
  ),
  activateAcademicSession
);

// =====================================================
// ARCHIVE
// =====================================================

router.patch(
  "/:id/archive",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL"
  ),
  archiveAcademicSession
);

// =====================================================
// UNARCHIVE
// =====================================================

router.patch(
  "/:id/unarchive",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL"
  ),
  unarchiveAcademicSession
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
  deleteAcademicSession
);

module.exports = router;