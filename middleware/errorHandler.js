/**
 * Centralized error-handling middleware.
 * Must be the LAST middleware registered in server.js (4-arg signature).
 */
function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  console.error(`[ERROR] ${req.method} ${req.path}:`, err.message);

  // Validation errors thrown manually as { status, message }
  if (err.status) {
    return res.status(err.status).json({
      error: err.name || "Error",
      message: err.message,
    });
  }

  // SQLite constraint violations
  if (err.code === "SQLITE_CONSTRAINT_UNIQUE") {
    return res.status(409).json({
      error: "Conflict",
      message: "A record with this value already exists.",
    });
  }

  if (err.code === "SQLITE_CONSTRAINT_NOTNULL") {
    return res.status(400).json({
      error: "Bad Request",
      message: "A required field is missing.",
    });
  }

  // Fallback: 500
  res.status(500).json({
    error: "Internal Server Error",
    message: "Something went wrong. Please try again later.",
  });
}

module.exports = errorHandler;
