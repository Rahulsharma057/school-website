const jwt = require("jsonwebtoken");
const User = require("../models/User");
const RevokedToken = require("../models/RevokedToken");

const authMiddleware = async (req, res, next) => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    // FIX: a JWT this app issues stays valid for 7 days regardless of
    // logout (confirmed live: the exact same cookie worked after a
    // successful logout call) since nothing server-side tracked whether
    // a given token had been logged out. Reject any token whose jti was
    // revoked — see RevokedToken.js and authController.js's logoutUser.
    if (decoded.jti) {
      const revoked = await RevokedToken.findOne({ jti: decoded.jti }).select("_id").lean();
      if (revoked) {
        return res.status(401).json({
          success: false,
          message: "Session has been logged out",
        });
      }
    }

    const user = await User.findById(decoded.id)
      .select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Account inactive",
      });
    }

    req.user = user;

    next();
  } catch (error) {
    console.error("AUTH ERROR:", error);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

module.exports = authMiddleware;