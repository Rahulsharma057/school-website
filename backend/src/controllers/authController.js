const jwt = require("jsonwebtoken");

const User = require("../models/User");
const RevokedToken = require("../models/RevokedToken");

const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");

const { hashPassword, comparePassword } = require("../services/authService");

const generateToken = require("../utils/generateToken");


const getCookieOptions = () => {
  const isProduction = process.env.NODE_ENV === "production";

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  };
};

exports.registerUser = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({
    email,
  });

  if (existingUser) {
    return res.status(400).json({
      success: false,

      message: "Email already registered",
    });
  }

  const hashedPassword = await hashPassword(password);

  const user = await User.create({
    name,

    email,

    password: hashedPassword,

    role: "STUDENT",
  });

  res.status(201).json(
    new ApiResponse(
      201,

      {
        id: user._id,

        name: user.name,

        email: user.email,

        role: user.role,
      },

      "Registration successful",
    ),
  );
});
// CREATE SUPER ADMIN (ONLY FIRST TIME)
//
// SECURITY: this route is intentionally public (there is no admin yet to
// authenticate as on a fresh install), so it must gate on state instead of
// a token — once ANY Super Admin exists, this becomes a hard 403 forever.
// Do not remove this check; without it, anyone who can reach the API can
// mint themselves a Super Admin account at any time.

exports.createSuperAdmin = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const superAdminExists = await User.exists({
    role: "SUPER_ADMIN",
  });

  if (superAdminExists) {
    return res.status(403).json({
      success: false,

      message:
        "Setup already completed. A Super Admin account already exists.",
    });
  }

  const existingUser = await User.findOne({
    email,
  });

  if (existingUser) {
    return res.status(400).json({
      success: false,

      message: "User already exists",
    });
  }

  const hashedPassword = await hashPassword(password);

  const user = await User.create({
    name,

    email,

    password: hashedPassword,

    role: "SUPER_ADMIN",
  });

  res.status(201).json(
    new ApiResponse(
      201,

      {
        id: user._id,

        name: user.name,

        email: user.email,

        role: user.role,
      },

      "Super Admin created successfully",
    ),
  );
});

// LOGIN COMMON USER

exports.loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({
    email,
  });

  if (!user) {
    return res.status(401).json({
      success: false,

      message: "Invalid email or password",
    });
  }

  if (!user.isActive) {
    return res.status(403).json({
      success: false,

      message: "Account inactive",
    });
  }

  const isMatch = await comparePassword(password, user.password);

  if (!isMatch) {
    return res.status(401).json({
      success: false,

      message: "Invalid email or password",
    });
  }

  const token = generateToken(user);

  user.lastLogin = new Date();

  await user.save();

res.cookie("token", token, getCookieOptions());

  res.json(
    new ApiResponse(
      200,

      {
        id: user._id,

        name: user.name,

        email: user.email,

        role: user.role,
      },

      "Login successful",
    ),
  );
});

// LOGOUT

exports.logoutUser = asyncHandler(async (req, res) => {
  // FIX: this used to only clear the cookie client-side — the token
  // itself stayed fully valid server-side for its whole 7-day life,
  // confirmed live by replaying the exact same cookie after logout and
  // getting a 200. Revoke this specific token (by its jti) so
  // authMiddleware rejects it from this point on, regardless of whether
  // a copy of the cookie survives the logout anywhere else.
  const token = req.cookies?.token;

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (decoded.jti && decoded.exp) {
        await RevokedToken.updateOne(
          { jti: decoded.jti },
          { $set: { jti: decoded.jti, expiresAt: new Date(decoded.exp * 1000) } },
          { upsert: true },
        );
      }
    } catch (_err) {
      // Already invalid/expired — nothing to revoke, logout proceeds as normal.
    }
  }

res.clearCookie("token", getCookieOptions());

  res.json({
    success: true,

    message: "Logout successful",
  });
});
