const mongoose = require("mongoose");

// Logout on a stateless JWT can only ever tell the browser to discard its
// cookie — it has no way on its own to stop that same token being replayed
// by anyone who already has a copy. This collection is the minimal fix:
// one row per logged-out token (by jti), kept only until that token would
// have expired anyway (the TTL index below deletes it then), checked by
// authMiddleware on every request.
const revokedTokenSchema = new mongoose.Schema({
  jti: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true },
});

revokedTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("RevokedToken", revokedTokenSchema);
