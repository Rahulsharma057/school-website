// FIX: every one of these used to fall straight through to the generic
// 500 branch below with Mongoose's raw internal error message leaked
// to the client — this exact pattern was found and locally patched
// three separate times in different controllers this session (Subject
// duplicate-create, Program creation, School settings' weekendDays
// enum). Handling the three common Mongoose error shapes HERE once
// closes the whole bug class globally, for every controller that
// doesn't (or forgets to) catch them itself. A controller with its own
// try/catch that already produces a clean response never reaches this
// middleware with a raw error in the first place, so this changes
// nothing for those.
const errorHandler = (err, req, res, next) => {
  console.error(err);

  if (!err.statusCode) {
    if (err.name === "ValidationError") {
      return res.status(400).json({ success: false, message: err.message });
    }

    if (err.code === 11000) {
      const field = err.keyValue ? Object.keys(err.keyValue)[0] : null;
      return res.status(409).json({
        success: false,
        message: field ? `A record with this ${field} already exists` : "Duplicate value — this record already exists",
      });
    }

    if (err.name === "CastError" && err.kind === "ObjectId") {
      return res.status(400).json({ success: false, message: `Invalid ID format: ${err.value}` });
    }
  }

  res.status(err.statusCode || 500).json({
    success: false,

    message: err.message || "Internal Server Error",
  });
};

module.exports = errorHandler;
