const express = require("express");

const router = express.Router();

const authMiddleware = require("../middlewares/authMiddleware");
const allowRoles = require("../middlewares/roleMiddleware");

const {
  createSection,
  getAllSections,
  getSectionsByClass,
  getSectionById,
  updateSection,
  deleteSection,
} = require("../controllers/sectionController");

// ================= CREATE =================

router.post(
  "/",
  authMiddleware,
  allowRoles("SUPER_ADMIN", "ADMIN", "PRINCIPAL"),
  createSection
);

// ================= GET ALL =================

router.get(
  "/",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL",
    "TEACHER"
  ),
  getAllSections
);

// ================= GET BY CLASS =================

router.get(
  "/class/:classId",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL",
    "TEACHER"
  ),
  getSectionsByClass
);

// ================= GET SINGLE =================

router.get(
  "/:id",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL",
    "TEACHER"
  ),
  getSectionById
);

// ================= UPDATE =================

router.patch(
  "/:id",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL"
  ),
  updateSection
);

// ================= DELETE =================

router.delete(
  "/:id",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN"
  ),
  deleteSection
);

module.exports = router;