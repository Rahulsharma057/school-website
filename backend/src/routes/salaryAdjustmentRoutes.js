const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/authMiddleware");
const allowRoles = require("../middlewares/roleMiddleware");
const { addAdjustment, getAdjustments } = require("../controllers/salaryAdjustmentController");

// Adding a payslip adjustment (bonus/deduction) is routine payroll work,
// same scope as generating salary and recording payments — accountant
// included, same as salaryRoutes.js.
const staffWithAccountant = allowRoles("SUPER_ADMIN", "ADMIN", "PRINCIPAL", "ACCOUNTANT");

router.post("/", authMiddleware, staffWithAccountant, addAdjustment);
router.get("/:salaryId", authMiddleware, staffWithAccountant, getAdjustments);

module.exports = router;