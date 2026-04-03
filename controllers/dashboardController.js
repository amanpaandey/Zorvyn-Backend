const { getDb } = require("../config/database");

/**
 * GET /dashboard/summary
 * Analyst + Admin – overall totals and net balance.
 */
function getSummary(req, res) {
  const db = getDb();

  const totals = db
    .prepare(
      `SELECT
         SUM(CASE WHEN type='income'  THEN amount ELSE 0 END) AS total_income,
         SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS total_expenses,
         COUNT(*) AS total_records
       FROM records WHERE deleted = 0`
    )
    .get();

  const net_balance = (totals.total_income || 0) - (totals.total_expenses || 0);

  res.json({
    data: {
      total_income:   totals.total_income   || 0,
      total_expenses: totals.total_expenses || 0,
      net_balance,
      total_records:  totals.total_records  || 0,
    },
  });
}

/**
 * GET /dashboard/category-totals
 * Analyst + Admin – totals broken down by category and type.
 */
function getCategoryTotals(req, res) {
  const rows = getDb()
    .prepare(
      `SELECT category, type, SUM(amount) AS total, COUNT(*) AS count
       FROM records WHERE deleted = 0
       GROUP BY category, type
       ORDER BY total DESC`
    )
    .all();

  res.json({ data: rows });
}

/**
 * GET /dashboard/monthly-trends
 * Analyst + Admin – income vs expenses per calendar month.
 * Query: year (optional, defaults to current year)
 */
function getMonthlyTrends(req, res) {
  const year = parseInt(req.query.year) || new Date().getFullYear();

  const rows = getDb()
    .prepare(
      `SELECT
         strftime('%Y-%m', date) AS month,
         SUM(CASE WHEN type='income'  THEN amount ELSE 0 END) AS income,
         SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS expenses,
         SUM(CASE WHEN type='income'  THEN amount ELSE -amount END) AS net
       FROM records
       WHERE deleted = 0 AND strftime('%Y', date) = ?
       GROUP BY month
       ORDER BY month ASC`
    )
    .all(String(year));

  res.json({ data: rows, year });
}

/**
 * GET /dashboard/weekly-trends
 * Analyst + Admin – income vs expenses per ISO week of the current year.
 */
function getWeeklyTrends(req, res) {
  const year = parseInt(req.query.year) || new Date().getFullYear();

  const rows = getDb()
    .prepare(
      `SELECT
         strftime('%Y-W%W', date) AS week,
         SUM(CASE WHEN type='income'  THEN amount ELSE 0 END) AS income,
         SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS expenses,
         SUM(CASE WHEN type='income'  THEN amount ELSE -amount END) AS net
       FROM records
       WHERE deleted = 0 AND strftime('%Y', date) = ?
       GROUP BY week
       ORDER BY week ASC`
    )
    .all(String(year));

  res.json({ data: rows, year });
}

/**
 * GET /dashboard/recent-activity
 * Analyst + Admin – last N records (default 10).
 */
function getRecentActivity(req, res) {
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));

  const rows = getDb()
    .prepare(
      `SELECT r.*, u.name AS created_by_name
       FROM records r
       JOIN users u ON u.id = r.created_by
       WHERE r.deleted = 0
       ORDER BY r.date DESC, r.id DESC
       LIMIT ?`
    )
    .all(limit);

  res.json({ data: rows });
}

module.exports = {
  getSummary,
  getCategoryTotals,
  getMonthlyTrends,
  getWeeklyTrends,
  getRecentActivity,
};
