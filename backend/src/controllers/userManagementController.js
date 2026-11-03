const bcrypt = require("bcryptjs");

const User = require("../models/User");
const TeacherProfile = require("../models/TeacherProfile");

const asyncHandler = require("../helpers/asyncHandler");

const ApiResponse = require("../helpers/ApiResponse");

const ALL_ROLES = [
  "SUPER_ADMIN",
  "ADMIN",
  "PRINCIPAL",
  "TEACHER",
  "ACCOUNTANT",
  "STUDENT",
  "PARENT",
];

// ================= VALIDATION HELPERS =================

const NAME_REGEX = /^[a-zA-Z\s.'-]{2,50}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[6-9]\d{9}$/; // Indian 10-digit mobile number

// FIX: updateUserCoreInfo (a true partial-update endpoint — its own
// field-assignment code below already does `if (field !== undefined)`
// per field) was calling this with no way to skip the "required" check
// for a field the caller never sent at all. Sending just {name} to
// change someone's name alone always failed with "Email is required",
// even though email was never meant to be touched. `partial: true`
// only enforces the required-ness check for a field that's actually
// present in the payload; format checks (regex) still run whenever a
// value IS provided, partial or not. createUser (which must always
// have both) never passes `partial`, so its behavior is unchanged.
function validateUserPayload({ name, email, phone, password, requirePassword, partial = false }) {
  const errors = {};

  if (!partial || name !== undefined) {
    if (!name || !name.trim()) {
      errors.name = "Name is required";
    } else if (!NAME_REGEX.test(name.trim())) {
      errors.name = "Enter a valid name (letters only, 2-50 characters)";
    }
  }

  if (!partial || email !== undefined) {
    if (!email || !email.trim()) {
      errors.email = "Email is required";
    } else if (!EMAIL_REGEX.test(email.trim())) {
      errors.email = "Enter a valid email address";
    }
  }

  if (phone && phone.trim() && !PHONE_REGEX.test(phone.trim())) {
    errors.phone = "Enter a valid 10-digit mobile number";
  }

  if (requirePassword) {
    if (!password || !password.trim()) {
      errors.password = "Password is required";
    } else if (password.trim().length < 6) {
      errors.password = "Password must be at least 6 characters";
    }
  } else if (password && password.trim() && password.trim().length < 6) {
    errors.password = "Password must be at least 6 characters";
  }

  return errors;
}

// ================= CREATE USER =================

exports.createUser = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role } = req.body;

  const errors = validateUserPayload({ name, email, phone, password, requirePassword: true });

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors,
    });
  }

  const finalRole = role && ALL_ROLES.includes(role) ? role : "STUDENT";

  const normalizedEmail = email.toLowerCase().trim();

  const existing = await User.findOne({ email: normalizedEmail });

  if (existing) {
    return res.status(400).json({
      success: false,
      message: "This email is already in use",
      errors: { email: "This email is already in use" },
    });
  }

  const hashedPassword = await bcrypt.hash(password.trim(), 10);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    phone: phone?.trim() || null,
    password: hashedPassword,
    role: finalRole,
    createdBy: req.user._id,
  });

  res.status(201).json(
    new ApiResponse(
      201,
      {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isActive: user.isActive,
      },
      "User created successfully",
    ),
  );
});

// ================= GET ALL USERS ================= (unchanged)

exports.getAllUsers = asyncHandler(async (req, res) => {
  const { search, role, page = 1, limit = 10 } = req.query;

  const pageNum = Math.max(parseInt(page, 10) || 1, 1);
  const limitNum = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
  const skip = (pageNum - 1) * limitNum;

  let query = {};

  if (search) {
    const safeSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    query.$or = [
      { name: { $regex: safeSearch, $options: "i" } },
      { email: { $regex: safeSearch, $options: "i" } },
    ];
  }

  if (role) {
    query.role = role;
  }

  const [users, total] = await Promise.all([
    User.find(query)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),

    User.countDocuments(query),
  ]);

  res.json(
    new ApiResponse(
      200,
      {
        users,
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(Math.ceil(total / limitNum), 1),
      },
      "Users fetched successfully",
    ),
  );
});

// ================= CHANGE ROLE ================= (unchanged)

exports.changeRole = asyncHandler(async (req, res) => {
  const { role } = req.body;

  const allowedRoles = ["ADMIN", "PRINCIPAL", "TEACHER", "ACCOUNTANT", "STUDENT", "PARENT"];

  if (!allowedRoles.includes(role)) {
    return res.status(400).json({ success: false, message: "Invalid role" });
  }

  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({ success: false, message: "User not found" });
  }

  if (user.role === "SUPER_ADMIN") {
    return res.status(403).json({ success: false, message: "Super Admin role cannot be changed" });
  }

  // FIX: this used to only flip User.role — every TEACHER-facing screen
  // (the Teachers table, salary, attendance, assignments, the teacher's
  // own portal profile) reads from TeacherProfile, not User.role, so a
  // user promoted to TEACHER here never showed up anywhere and every
  // teacher-only action on them 404'd. TeacherProfile has exactly one
  // required field (`user`) — everything else defaults safely — so a
  // minimal profile can be created right here; the admin fills the rest
  // in from the Teachers table afterward, same as any other teacher.
  if (role === "TEACHER") {
    const existingProfile = await TeacherProfile.findOne({ user: user._id });
    if (!existingProfile) {
      await TeacherProfile.create({ user: user._id });
    }
  }

  // STUDENT needs far more than a blank profile to function (class,
  // section, academic session, roll number, enrollment) — none of which
  // can be safely guessed here. Rather than silently leave a STUDENT
  // user with no StudentProfile/enrollment (same class of bug as above,
  // but with no safe auto-fix), point the admin at the real flow.
  if (role === "STUDENT") {
    return res.status(400).json(
      new ApiResponse(
        400,
        null,
        "Use Admin > Students > Create Student to make a user a student — it needs a class, section and enrollment that can't be set from here.",
      ),
    );
  }

  user.role = role;
  user.createdBy = req.user._id;

  await user.save();

  res.json(new ApiResponse(200, { id: user._id, role: user.role }, "Role updated successfully"));
});

// ================= CHANGE STATUS ================= (unchanged)

exports.changeStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({ success: false, message: "User not found" });
  }

  if (user.role === "SUPER_ADMIN") {
    return res.status(403).json({ success: false, message: "Super Admin cannot be deactivated" });
  }

  user.isActive = req.body.isActive;

  await user.save();

  res.json(new ApiResponse(200, user, "Status updated successfully"));
});

// ================= UPDATE USER CORE INFO =================

exports.updateUserCoreInfo = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body;

  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({ success: false, message: "User not found" });
  }

  if (user.role === "SUPER_ADMIN" && req.user.role !== "SUPER_ADMIN") {
    return res.status(403).json({ success: false, message: "Cannot modify a Super Admin account" });
  }

  const errors = validateUserPayload({ name, email, phone, password, requirePassword: false, partial: true });

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors,
    });
  }

  if (email !== undefined) {
    const normalizedEmail = email.toLowerCase().trim();

    if (normalizedEmail !== user.email) {
      const existingEmail = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });

      if (existingEmail) {
        return res.status(400).json({
          success: false,
          message: "This email is already in use",
          errors: { email: "This email is already in use" },
        });
      }

      user.email = normalizedEmail;
    }
  }

  if (name !== undefined) {
    user.name = name.trim();
  }

  if (phone !== undefined) {
    user.phone = phone.trim() || null;
  }

  if (password !== undefined && password.trim() !== "") {
    user.password = await bcrypt.hash(password.trim(), 10);
  }

  await user.save();

  res.json(
    new ApiResponse(
      200,
      { id: user._id, name: user.name, email: user.email, phone: user.phone },
      "User information updated successfully",
    ),
  );
});

// ================= DELETE USER ================= (unchanged)

exports.deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({ success: false, message: "User not found" });
  }

  if (user.role === "SUPER_ADMIN") {
    return res.status(403).json({ success: false, message: "Super Admin cannot be deleted" });
  }

  await user.deleteOne();

  res.json({ success: true, message: "User deleted successfully" });
});

// ================= BULK DELETE USERS ================= (unchanged)

exports.bulkDeleteUsers = asyncHandler(async (req, res) => {
  const { ids } = req.body;

  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ success: false, message: "No users selected" });
  }

  const superAdmins = await User.find({ _id: { $in: ids }, role: "SUPER_ADMIN" }).select("_id");

  const superAdminIds = superAdmins.map((u) => u._id.toString());

  const deletableIds = ids.filter((id) => !superAdminIds.includes(id));

  if (deletableIds.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Selected users cannot be deleted (Super Admin protected)",
    });
  }

  const result = await User.deleteMany({ _id: { $in: deletableIds } });

  res.json(
    new ApiResponse(
      200,
      { deletedCount: result.deletedCount, skippedSuperAdmins: superAdminIds.length },
      superAdminIds.length > 0
        ? `${result.deletedCount} user(s) deleted. ${superAdminIds.length} Super Admin account(s) skipped.`
        : `${result.deletedCount} user(s) deleted successfully`,
    ),
  );
});