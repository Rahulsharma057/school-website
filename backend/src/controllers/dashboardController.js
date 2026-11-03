const News = require("../models/News");
const GalleryImage = require("../models/GalleryImage");
const Announcement = require("../models/Announcement");
const TeacherProfile = require("../models/TeacherProfile");
const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");

// ================= ADMIN DASHBOARD STATS =================
// GET /dashboard/stats
//
// Backs the 4 summary cards on /admin/dashboard, which previously
// showed hardcoded `value: 0` for every card — no API call existed at
// all. "Events" maps to Announcement.type === "event" (the model's own
// ANNOUNCEMENT_TYPES includes "event" as a distinct type, not a
// separate Event model). "Faculty" counts ACTIVE teacher profiles only
// — a LEFT teacher shouldn't inflate the headline count.
exports.getAdminDashboardStats = asyncHandler(async (req, res) => {
  const [totalNews, totalGalleryImages, totalEvents, totalFaculty] = await Promise.all([
    News.countDocuments({}),
    GalleryImage.countDocuments({}),
    Announcement.countDocuments({ type: "event" }),
    TeacherProfile.countDocuments({ status: "ACTIVE" }),
  ]);

  res.json(
    new ApiResponse(
      200,
      { totalNews, totalGalleryImages, totalEvents, totalFaculty },
      "Dashboard stats fetched successfully",
    ),
  );
});
