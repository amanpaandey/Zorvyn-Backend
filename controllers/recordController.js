const { getDb } = require("../config/database");

const VALID_TYPES = ["income", "expense"];

function validate(condition, message, status = 400) {
  if (!condition) {
    const err = new Error(message);
    err.status = status;
    throw err;
  }
}

// ─── List / Filter ─────────────────────────────────────────────────────────────

/**
 * GET /records
 * Analyst + Admin – list non-deleted records with optional filters.
 * Query params: type, category, date_from, date_to, page, limit
 */
function listRecords(req, res, next) {
  try {
    const { type, category, date_from, date_to, page = 1, limit = 20 } = req.query;

    const conditions = ["r.deleted = 0"];
    const params = [];

    if (type) {
      validate(VALID_TYPES.includes(type), `type must be one of: ${VALID_TYPES.join(", ")}.`);
      conditions.push("r.type = ?");
      params.push(type);
    }
    if (category) {
      conditions.push("LOWER(r.category) = LOWER(?)");
      params.push(category);
    }
    if (date_from) {
      validate(/^\d{4}-\d{2}-\d{2}$/.test(date_from), "date_from must be YYYY-MM-DD.");
      conditions.push("r.date >= ?");
      params.push(date_from);
    }
    if (date_to) {
      validate(/^\d{4}-\d{2}-\d{2}$/.test(date_to), "date_to must be YYYY-MM-DD.");
      conditions.push("r.date <= ?");
      params.push(date_to);
    }

    const where = conditions.join(" AND ");

    const pageNum  = Math.max(1, parseInt(page)  || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 20));
    const offset   = (pageNum - 1) * limitNum;

    const total = getDb()
      .prepare(`SELECT COUNT(*) AS c FROM records r WHERE ${where}`)
      .get(...params).c;

    const rows = getDb()
      .prepare(
        `SELECT r.*, u.name AS created_by_name
         FROM records r
         JOIN users u ON u.id = r.created_by
         WHERE ${where}
         ORDER BY r.date DESC, r.id DESC
         LIMIT ? OFFSET ?`
      )
      .all(...params, limitNum, offset);

    res.json({
      data: rows,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    next(err);
  }
}

// ─── Get Single ────────────────────────────────────────────────────────────────

/**
 * GET /records/:id
 */
function getRecord(req, res) {
  const row = getDb()
    .prepare(
      `SELECT r.*, u.name AS created_by_name
       FROM records r
       JOIN users u ON u.id = r.created_by
       WHERE r.id = ? AND r.deleted = 0`
    )
    .get(req.params.id);

  if (!row) return res.status(404).json({ error: "Not Found", message: "Record not found." });
  res.json({ data: row });
}

// ─── Create ────────────────────────────────────────────────────────────────────

/**
 * POST /records
 * Admin only.
 */
function createRecord(req, res, next) {
  try {
    const { amount, type, category, date, notes } = req.body;

    validate(amount !== undefined && amount !== null, "amount is required.");
    validate(parseFloat(amount) > 0, "amount must be a positive number.");
    validate(VALID_TYPES.includes(type), `type must be one of: ${VALID_TYPES.join(", ")}.`);
    validate(category && category.trim(), "category is required.");
    validate(date && /^\d{4}-\d{2}-\d{2}$/.test(date), "date is required and must be YYYY-MM-DD.");

    const result = getDb()
      .prepare(
        `INSERT INTO records (amount, type, category, date, notes, created_by)
         VALUES (@amount, @type, @category, @date, @notes, @created_by)`
      )
      .run({
        amount:     parseFloat(amount),
        type,
        category:   category.trim(),
        date,
        notes:      notes ? notes.trim() : null,
        created_by: req.user.id,
      });

    const created = getDb()
      .prepare("SELECT * FROM records WHERE id = ?")
      .get(result.lastInsertRowid);

    res.status(201).json({ data: created, message: "Record created." });
  } catch (err) {
    next(err);
  }
}

// ─── Update ────────────────────────────────────────────────────────────────────

/**
 * PATCH /records/:id
 * Admin only.
 */
function updateRecord(req, res, next) {
  try {
    const db  = getDb();
    const existing = db.prepare("SELECT * FROM records WHERE id = ? AND deleted = 0").get(req.params.id);
    if (!existing) return res.status(404).json({ error: "Not Found", message: "Record not found." });

    const { amount, type, category, date, notes } = req.body;

    if (amount !== undefined) validate(parseFloat(amount) > 0, "amount must be a positive number.");
    if (type)    validate(VALID_TYPES.includes(type), `type must be one of: ${VALID_TYPES.join(", ")}.`);
    if (date)    validate(/^\d{4}-\d{2}-\d{2}$/.test(date), "date must be YYYY-MM-DD.");

    const newAmount   = amount   !== undefined ? parseFloat(amount)  : existing.amount;
    const newType     = type     || existing.type;
    const newCategory = category ? category.trim()                   : existing.category;
    const newDate     = date     || existing.date;
    const newNotes    = notes    !== undefined ? notes               : existing.notes;

    db.prepare(
      `UPDATE records SET amount=?, type=?, category=?, date=?, notes=?, updated_at=datetime('now')
       WHERE id=?`
    ).run(newAmount, newType, newCategory, newDate, newNotes, req.params.id);

    const updated = db.prepare("SELECT * FROM records WHERE id = ?").get(req.params.id);
    res.json({ data: updated, message: "Record updated." });
  } catch (err) {
    next(err);
  }
}

// ─── Soft Delete ───────────────────────────────────────────────────────────────

/**
 * DELETE /records/:id
 * Admin only – soft delete.
 */
function deleteRecord(req, res, next) {
  try {
    const db = getDb();
    const existing = db.prepare("SELECT * FROM records WHERE id = ? AND deleted = 0").get(req.params.id);
    if (!existing) return res.status(404).json({ error: "Not Found", message: "Record not found." });

    db.prepare("UPDATE records SET deleted = 1, updated_at = datetime('now') WHERE id = ?")
      .run(req.params.id);

    res.json({ message: "Record deleted (soft)." });
  } catch (err) {
    next(err);
  }
}

module.exports = { listRecords, getRecord, createRecord, updateRecord, deleteRecord };
