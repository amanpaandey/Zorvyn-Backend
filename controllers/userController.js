const { getDb } = require("../config/database");

const VALID_ROLES   = ["viewer", "analyst", "admin"];
const VALID_STATUSES = ["active", "inactive"];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateApiKey() {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let key = "key-";
  for (let i = 0; i < 24; i++) key += chars[Math.floor(Math.random() * chars.length)];
  return key;
}

function sanitizeUser(user) {
  // Never expose the api_key in list responses; show only in create response
  const { api_key, ...safe } = user; // eslint-disable-line no-unused-vars
  return safe;
}

function validate(condition, message, status = 400) {
  if (!condition) {
    const err = new Error(message);
    err.status = status;
    throw err;
  }
}

// ─── Controllers ──────────────────────────────────────────────────────────────

/**
 * GET /users
 * Admin only – list all users.
 */
function listUsers(req, res) {
  const users = getDb()
    .prepare("SELECT id, name, email, role, status, created_at FROM users")
    .all();
  res.json({ data: users, total: users.length });
}

/**
 * GET /users/:id
 * Admin only – get a single user.
 */
function getUser(req, res) {
  const user = getDb()
    .prepare("SELECT id, name, email, role, status, created_at FROM users WHERE id = ?")
    .get(req.params.id);

  if (!user) return res.status(404).json({ error: "Not Found", message: "User not found." });
  res.json({ data: user });
}

/**
 * POST /users
 * Admin only – create a new user.
 */
function createUser(req, res, next) {
  try {
    const { name, email, role = "viewer" } = req.body;

    validate(name && name.trim(), "Name is required.");
    validate(email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), "A valid email is required.");
    validate(VALID_ROLES.includes(role), `Role must be one of: ${VALID_ROLES.join(", ")}.`);

    const apiKey = generateApiKey();

    const result = getDb()
      .prepare(
        "INSERT INTO users (name, email, role, api_key) VALUES (@name, @email, @role, @api_key)"
      )
      .run({ name: name.trim(), email: email.toLowerCase(), role, api_key: apiKey });

    const created = getDb()
      .prepare("SELECT * FROM users WHERE id = ?")
      .get(result.lastInsertRowid);

    // Return api_key only at creation time
    res.status(201).json({ data: created, message: "User created. Store the api_key safely – it will not be shown again." });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /users/:id
 * Admin only – update name, role, or status.
 */
function updateUser(req, res, next) {
  try {
    const db = getDb();
    const existing = db.prepare("SELECT * FROM users WHERE id = ?").get(req.params.id);
    if (!existing) return res.status(404).json({ error: "Not Found", message: "User not found." });

    const { name, role, status } = req.body;

    if (role)   validate(VALID_ROLES.includes(role),    `Role must be one of: ${VALID_ROLES.join(", ")}.`);
    if (status) validate(VALID_STATUSES.includes(status), `Status must be one of: ${VALID_STATUSES.join(", ")}.`);

    const newName   = (name   && name.trim())   || existing.name;
    const newRole   = role   || existing.role;
    const newStatus = status || existing.status;

    db.prepare("UPDATE users SET name = ?, role = ?, status = ? WHERE id = ?")
      .run(newName, newRole, newStatus, req.params.id);

    const updated = db
      .prepare("SELECT id, name, email, role, status, created_at FROM users WHERE id = ?")
      .get(req.params.id);

    res.json({ data: updated, message: "User updated." });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /users/:id
 * Admin only – hard delete (cannot delete yourself).
 */
function deleteUser(req, res, next) {
  try {
    const db = getDb();

    validate(
      parseInt(req.params.id) !== req.user.id,
      "You cannot delete your own account.",
      400
    );

    const existing = db.prepare("SELECT * FROM users WHERE id = ?").get(req.params.id);
    if (!existing) return res.status(404).json({ error: "Not Found", message: "User not found." });

    db.prepare("DELETE FROM users WHERE id = ?").run(req.params.id);
    res.json({ message: "User deleted." });
  } catch (err) {
    next(err);
  }
}

module.exports = { listUsers, getUser, createUser, updateUser, deleteUser };
