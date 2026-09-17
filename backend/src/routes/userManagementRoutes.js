const express = require("express");

const router = express.Router();

const authMiddleware = require("../middlewares/authMiddleware");

const allowRoles = require("../middlewares/roleMiddleware");

const {
  createUser,
  getAllUsers,
  changeRole,
  changeStatus,
  deleteUser,
  bulkDeleteUsers,
  updateUserCoreInfo,
} = require("../controllers/userManagementController");

router.post("/", authMiddleware, allowRoles("SUPER_ADMIN"), createUser);

router.get("/", authMiddleware, allowRoles("SUPER_ADMIN"), getAllUsers);

router.patch("/:id/role", authMiddleware, allowRoles("SUPER_ADMIN"), changeRole);

router.patch("/:id/status", authMiddleware, allowRoles("SUPER_ADMIN"), changeStatus);

router.patch(
  "/:id/core-info",
  authMiddleware,
  allowRoles("SUPER_ADMIN", "ADMIN", "PRINCIPAL"),
  updateUserCoreInfo,
);

router.delete("/bulk", authMiddleware, allowRoles("SUPER_ADMIN"), bulkDeleteUsers);

router.delete("/:id", authMiddleware, allowRoles("SUPER_ADMIN"), deleteUser);

module.exports = router;