const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/authMiddleware");
const allowRoles = require("../middlewares/roleMiddleware");
const {
  setSalaryStructure,
  getCurrentSalaryStructure,
  generateMonthlySalary,
  addPayment,
  getTeacherSalaryHistory,
  getMySalary,
} = require("../controllers/salaryController");

const staffOnly = allowRoles("SUPER_ADMIN", "ADMIN", "PRINCIPAL");
// Accountant runs payroll (view structure, generate, record payments) but
// does not decide a teacher's basic pay — that stays an admin/principal call.
const staffWithAccountant = allowRoles("SUPER_ADMIN", "ADMIN", "PRINCIPAL", "ACCOUNTANT");

router.post("/structure", authMiddleware, staffOnly, setSalaryStructure);
router.get("/structure/:teacherId", authMiddleware, staffWithAccountant, getCurrentSalaryStructure);

router.post("/generate", authMiddleware, staffWithAccountant, generateMonthlySalary);
router.patch("/:id/pay", authMiddleware, staffWithAccountant, addPayment);

router.get("/history/:teacherId", authMiddleware, staffWithAccountant, getTeacherSalaryHistory);
router.get("/my-salary", authMiddleware, allowRoles("TEACHER"), getMySalary);

module.exports = router;