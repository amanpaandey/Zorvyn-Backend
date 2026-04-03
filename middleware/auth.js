const { getDb } = require("../config/database");

/**
 * Mock authentication middleware.
 * Reads the `x-api-key` header, looks up the matching user, and attaches
 * `req.user` for downstream use.
 */
function authenticate(req, res, next) {
  const apiKey = req.headers["x-api-key"];

  if (!apiKey) {
    return res.status(401).json({
      error: "Unauthorized",
      message: "Missing x-api-key header.",
    });
  }

  const user = getDb()
    .prepare("SELECT * FROM users WHERE api_key = ?")
    .get(apiKey);

  if (!user) {
    return res.status(401).json({
      error: "Unauthorized",
      message: "Invalid API key.",
    });
  }

  if (user.status === "inactive") {
    return res.status(403).json({
      error: "Forbidden",
      message: "Your account is inactive. Contact an administrator.",
    });
  }

  req.user = user;
  next();
}

/**
 * Role-based access-control factory.
 * Usage: authorize("admin", "analyst")
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized", message: "Not authenticated." });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: "Forbidden",
        message: `This action requires one of the following roles: ${roles.join(", ")}.`,
      });
    }

    next();
  };
}

module.exports = { authenticate, authorize };
