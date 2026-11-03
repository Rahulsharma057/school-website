const notFound = (req, res, next) => {
  const error = new Error(`Route Not Found - ${req.originalUrl}`);

  // FIX: errorHandler.js reads `err.statusCode` to pick the response
  // status (`res.status(err.statusCode || 500)`) — it has no memory of
  // whatever `res.status()` was called with earlier in the chain, so the
  // `res.status(404)` below was always silently overwritten back to 500
  // by the time the response actually went out.
  error.statusCode = 404;

  next(error);
};

module.exports = notFound;
