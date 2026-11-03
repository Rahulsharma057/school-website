const jwt = require("jsonwebtoken");
const { randomUUID } = require("crypto");

const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,

      role: user.role,

      // FIX: a unique id per issued token — this is what makes logout
      // able to revoke THIS specific token (see RevokedToken.js /
      // authMiddleware.js) without needing to track anything else about
      // the session.
      jti: randomUUID(),
    },

    process.env.JWT_SECRET,

    {
      expiresIn: process.env.JWT_EXPIRES_IN,
    },
  );
};

module.exports = generateToken;
