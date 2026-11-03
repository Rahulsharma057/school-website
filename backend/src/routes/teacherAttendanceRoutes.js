const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/authMiddleware");
const allowRoles = require("../middlewares/roleMiddleware");
const {
  markTeacherAttendance,
  getTeacherAttendanceByMonth,
  getTeacherAttendanceForDate,
} = require("../controllers/teacherAttendanceController");

router.post("/mark", authMiddleware, allowRoles("SUPER_ADMIN", "ADMIN", "PRINCIPAL"), markTeacherAttendance);
router.get(
  "/by-date",
  authMiddleware,
  allowRoles("SUPER_ADMIN", "ADMIN", "PRINCIPAL", "ACCOUNTANT"),
  getTeacherAttendanceForDate
);
router.get(
  "/",
  authMiddleware,
  // Accountant needs this for payroll (attendance feeds salary calc) —
  // sidebar already links them here, view-only is enough.
  allowRoles("SUPER_ADMIN", "ADMIN", "PRINCIPAL", "TEACHER", "ACCOUNTANT"),
  getTeacherAttendanceByMonth
);

module.exports = router;