const SalaryAdjustment = require("../models/SalaryAdjustment");
const MonthlySalary = require("../models/MonthlySalary");
const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");

// ================= ADD ADJUSTMENT (Deduction/Bonus) =================
// Access: SUPER_ADMIN, ADMIN, PRINCIPAL

exports.addAdjustment = asyncHandler(async (req, res) => {
  const { monthlySalaryId, type, amount, reason } = req.body;

  if (!["DEDUCTION", "BONUS"].includes(type)) {
    return res.status(400).json(new ApiResponse(400, null, "type must be DEDUCTION or BONUS"));
  }

  if (!amount || Number(amount) <= 0) {
    return res.status(400).json(new ApiResponse(400, null, "amount must be greater than 0"));
  }

  if (!reason?.trim()) {
    return res.status(400).json(new ApiResponse(400, null, "reason is required"));
  }

  const salary = await MonthlySalary.findById(monthlySalaryId);
  if (!salary) {
    return res.status(404).json(new ApiResponse(404, null, "Salary record not found"));
  }

  if (salary.status === "PAID") {
    return res.status(400).json(
      new ApiResponse(400, null, "Cannot adjust a payroll that has already been fully paid"),
    );
  }

  const adjustment = await SalaryAdjustment.create({
    monthlySalary: monthlySalaryId,
    type,
    amount,
    reason,
    addedBy: req.user._id,
  });

  // netSalary recalculate karo
  if (type === "DEDUCTION") {
    salary.totalDeductions += Number(amount);
  } else {
    salary.totalBonus += Number(amount);
  }
  salary.netSalary = salary.calculatedSalary - salary.totalDeductions + salary.totalBonus;
  salary.dueAmount = salary.netSalary - salary.paidAmount;
  // FIX: dueAmount <= 0 alone isn't "PAID" — a deduction can push
  // netSalary to 0 or negative without a single rupee ever being paid
  // (e.g. a near-zero calculatedSalary plus any deduction). Same rule
  // generateMonthlySalary already applies.
  salary.status =
    salary.paidAmount > 0 && salary.dueAmount <= 0 ? "PAID" : salary.paidAmount > 0 ? "PARTIAL" : "PENDING";
  await salary.save();

  res.status(201).json(new ApiResponse(201, { adjustment, salary }, "Adjustment added successfully"));
});

// ================= GET ADJUSTMENTS FOR A SALARY RECORD =================

exports.getAdjustments = asyncHandler(async (req, res) => {
  const adjustments = await SalaryAdjustment.find({ monthlySalary: req.params.salaryId }).sort({ createdAt: -1 });
  res.json(new ApiResponse(200, adjustments, "Adjustments fetched successfully"));
});