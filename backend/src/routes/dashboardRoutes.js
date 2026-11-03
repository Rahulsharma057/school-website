const express = require("express");
const router = express.Router();

const authMiddleware = require("../middlewares/authMiddleware");
const allowRoles = require("../middlewares/roleMiddleware");
const { getAdminDashboardStats } = require("../controllers/dashboardController");

router.get(
  "/stats",
  authMiddleware,
  allowRoles("SUPER_ADMIN", "ADMIN", "PRINCIPAL", "EDITOR"),
  getAdminDashboardStats,
);

module.exports = router;
