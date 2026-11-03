const express = require("express");

const router = express.Router();

const authMiddleware = require("../middlewares/authMiddleware");
const allowRoles = require("../middlewares/roleMiddleware");

const {
  createClass,
  getAllClasses,
  getClassById,
  updateClass,
  deleteClass,
} = require("../controllers/classController");

router.post(
  "/",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL"
  ),
  createClass
);

router.get(
  "/",
  authMiddleware,
  // ACCOUNTANT needs this to pick a class on any fee screen (Assign Fee,
  // Due List, Fee Structures) — read-only, same scope as everywhere else
  // Accountant appears (salaryRoutes.js, feeStructureRoutes.js, etc).
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL",
    "TEACHER",
    "ACCOUNTANT"
  ),
  getAllClasses
);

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
  getClassById
);

router.patch(
  "/:id",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "PRINCIPAL"
  ),
  updateClass
);

router.delete(
  "/:id",
  authMiddleware,
  allowRoles(
    "SUPER_ADMIN",
    "ADMIN"
  ),
  deleteClass
);

module.exports = router;