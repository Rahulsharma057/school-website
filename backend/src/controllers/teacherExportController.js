const XLSX = require("xlsx");
const mongoose = require("mongoose");

const TeacherProfile = require("../models/TeacherProfile");

const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");

const value = (data) => (data === undefined || data === null ? "" : data);

const formatDate = (date) => {
  if (!date) return "";
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().split("T")[0];
};

// ======================================================
// EXPORT TEACHERS TO EXCEL — same conventions as
// studentExportController.exportStudents (optional classId-equivalent
// filtering, column headers that the importer above reads back
// 1:1 for round-tripping).
// ======================================================

exports.exportTeachers = asyncHandler(async (req, res) => {
  const { schoolId = "", status = "", search = "" } = req.query;

  const filter = {};

  if (schoolId) {
    if (!mongoose.Types.ObjectId.isValid(schoolId)) {
      return res.status(400).json(new ApiResponse(400, null, "Invalid school ID"));
    }
    filter.school = schoolId;
  }

  if (status) {
    filter.status = status;
  }

  if (search.trim()) {
    const User = require("../models/User");
    const term = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(term, "i");

    const matchingUsers = await User.find({
      role: "TEACHER",
      $or: [{ name: regex }, { email: regex }],
    })
      .select("_id")
      .lean();

    filter.$or = [
      { employeeId: regex },
      { user: { $in: matchingUsers.map((user) => user._id) } },
    ];
  }

  const teachers = await TeacherProfile.find(filter)
    .populate("user", "name email role isActive createdAt updatedAt")
    .populate("school", "name")
    .sort({ createdAt: -1 })
    .lean();

  if (!teachers.length) {
    return res.status(404).json(new ApiResponse(404, null, "No teachers found"));
  }

  const rows = teachers.map((teacher) => {
    const address = teacher.address || {};
    const emergency = teacher.emergencyContact || {};

    return {
      "User ID": value(teacher.user?._id),
      "Teacher Name": value(teacher.user?.name),
      "Email": value(teacher.user?.email),
      "User Active": value(teacher.user?.isActive),

      "Teacher Profile ID": value(teacher._id),
      "School": value(teacher.school?.name),
      "Status": value(teacher.status),
      "Profile Status": value(teacher.profileStatus),
      "Employee ID": value(teacher.employeeId),

      "Qualification": value(teacher.qualification),
      "Specialization": value(teacher.specialization),
      "Other Qualification": value(teacher.otherQualification),
      "Employment Type": value(teacher.employmentType),
      "Experience Years": value(teacher.experienceYears),
      "Subjects": Array.isArray(teacher.subjects) ? teacher.subjects.join(", ") : "",
      "Previous Institutions": Array.isArray(teacher.previousInstitutions)
        ? teacher.previousInstitutions.join(", ")
        : "",
      "Joining Date": formatDate(teacher.joiningDate),

      "Phone": value(teacher.phone),
      "Alternate Phone": value(teacher.alternatePhone),
      "Personal Email": value(teacher.personalEmail),

      "Address Street": value(address.street),
      "Address City": value(address.city),
      "Address State": value(address.state),
      "Address Pincode": value(address.pincode),

      "Emergency Contact Name": value(emergency.name),
      "Emergency Contact Phone": value(emergency.phone),
      "Emergency Contact Relation": value(emergency.relation),

      "Date of Birth": formatDate(teacher.dateOfBirth),
      "Gender": value(teacher.gender),
      "Blood Group": value(teacher.bloodGroup),
      "Marital Status": value(teacher.maritalStatus),
      "Category": value(teacher.category),
      "Religion": value(teacher.religion),
      "Nationality": value(teacher.nationality),

      "Aadhar Number": value(teacher.aadharNumber),
      "PAN Number": value(teacher.panNumber),

      "Bank Account": value(teacher.bankAccount),
      "IFSC": value(teacher.ifsc),
      "Bank Name": value(teacher.bankName),
      "Account Holder Name": value(teacher.accountHolderName),

      "Left Reason": value(teacher.leftReason),
      "Left Date": formatDate(teacher.leftDate),

      "Created At": formatDate(teacher.createdAt),
      "Updated At": formatDate(teacher.updatedAt),
    };
  });

  const applyColumnWidths = (worksheet, sheetRows) => {
    const headers = Object.keys(sheetRows[0]);

    worksheet["!cols"] = headers.map((header) => {
      let maxLength = header.length;

      for (const row of sheetRows) {
        maxLength = Math.max(maxLength, String(row[header] ?? "").length);
      }

      return { wch: Math.min(Math.max(maxLength + 2, 12), 40) };
    });
  };

  const sanitizeSheetName = (name) =>
    (String(name || "Sheet").replace(/[:\\/?*[\]]/g, "-").trim() || "Sheet").slice(0, 31);

  const workbook = XLSX.utils.book_new();

  // Same "All -> one sheet per group" behavior as student export, here
  // grouped by school (no-op / a single "Teachers" sheet when a
  // specific schoolId filter was given, or when there's only one
  // school either way).
  if (schoolId) {
    const worksheet = XLSX.utils.json_to_sheet(rows);
    applyColumnWidths(worksheet, rows);
    XLSX.utils.book_append_sheet(workbook, worksheet, "Teachers");
  } else {
    const groups = new Map();

    teachers.forEach((teacher, index) => {
      const key = teacher.school?.name || "Unassigned";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(rows[index]);
    });

    if (groups.size <= 1) {
      const worksheet = XLSX.utils.json_to_sheet(rows);
      applyColumnWidths(worksheet, rows);
      XLSX.utils.book_append_sheet(workbook, worksheet, "Teachers");
    } else {
      const usedNames = new Set();

      for (const [key, groupRows] of groups.entries()) {
        let sheetName = sanitizeSheetName(key);
        let suffix = 1;

        while (usedNames.has(sheetName.toLowerCase())) {
          suffix += 1;
          sheetName = sanitizeSheetName(`${key}-${suffix}`);
        }

        usedNames.add(sheetName.toLowerCase());

        const worksheet = XLSX.utils.json_to_sheet(groupRows);
        applyColumnWidths(worksheet, groupRows);
        XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
      }
    }
  }

  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

  const fileName = `teachers_${new Date().toISOString().slice(0, 10)}.xlsx`;

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  );
  res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);

  return res.send(buffer);
});
