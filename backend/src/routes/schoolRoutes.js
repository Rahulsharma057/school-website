const express = require("express");

const router = express.Router();

const authMiddleware = require("../middlewares/authMiddleware");
const allowRoles = require("../middlewares/roleMiddleware");

const {
  getSchool,
  getSchoolPublicInfo,
  createSchool,
  updateSchool,
  getSchoolMetadata,
  updateSchoolMetadata,
} = require("../controllers/schoolController");

// =====================================================
// GET SCHOOL PUBLIC INFO (no auth — login screen, public site)
// IMPORTANT: kept separate from "/" and placed before it so it's
// never accidentally shadowed by future dynamic routes.
// =====================================================

router.get("/public", getSchoolPublicInfo);

// =====================================================
// GET SCHOOL (admin — full config)
// =====================================================

router.get(
  "/",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL"
  ),
  getSchool
);

// =====================================================
// CREATE SCHOOL
// =====================================================

router.post(
  "/",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN"
  ),
  createSchool
);

// =====================================================
// UPDATE SCHOOL
// =====================================================

router.patch(
  "/",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN"
  ),
  updateSchool
);

// =====================================================
// GET METADATA
// =====================================================

router.get(
  "/metadata",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL"
  ),
  getSchoolMetadata
);

// =====================================================
// UPDATE METADATA
// =====================================================

router.patch(
  "/metadata",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN"
  ),
  updateSchoolMetadata
);

module.exports = router;