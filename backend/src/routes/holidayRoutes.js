const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/authMiddleware");
const allowRoles = require("../middlewares/roleMiddleware");
const {
  addHoliday,
  getHolidaysByYear,
  checkHolidayOnDate,
  updateHoliday,
  deleteHoliday,
} = require("../controllers/holidayController");

const staffOnly = allowRoles("SUPER_ADMIN", "ADMIN", "PRINCIPAL");

router.post("/", authMiddleware, staffOnly, addHoliday);

// IMPORTANT: /check must come before the /:year catch-all, or Express
// would try to match "check" as a year.
router.get("/check", authMiddleware, checkHolidayOnDate);

router.get("/:year", authMiddleware, getHolidaysByYear);
router.patch("/:id", authMiddleware, staffOnly, updateHoliday);
router.delete("/:id", authMiddleware, staffOnly, deleteHoliday);

module.exports = router;
