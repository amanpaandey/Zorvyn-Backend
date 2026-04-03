const Database = require("better-sqlite3");
const path = require("path");

const DB_PATH = path.join(__dirname, "../finance.db");

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
  }
  return db;
}

function initializeDatabase() {
  const database = getDb();

  // Users table
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      name      TEXT    NOT NULL,
      email     TEXT    NOT NULL UNIQUE,
      role      TEXT    NOT NULL DEFAULT 'viewer' CHECK(role IN ('viewer','analyst','admin')),
      status    TEXT    NOT NULL DEFAULT 'active'  CHECK(status IN ('active','inactive')),
      api_key   TEXT    NOT NULL UNIQUE,
      created_at TEXT   NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Financial records table
  database.exec(`
    CREATE TABLE IF NOT EXISTS records (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      amount      REAL    NOT NULL CHECK(amount > 0),
      type        TEXT    NOT NULL CHECK(type IN ('income','expense')),
      category    TEXT    NOT NULL,
      date        TEXT    NOT NULL,
      notes       TEXT,
      created_by  INTEGER NOT NULL REFERENCES users(id),
      deleted     INTEGER NOT NULL DEFAULT 0,
      created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Seed demo users if table is empty
  const count = database.prepare("SELECT COUNT(*) AS c FROM users").get().c;
  if (count === 0) {
    const seed = database.prepare(`
      INSERT INTO users (name, email, role, status, api_key)
      VALUES (@name, @email, @role, @status, @api_key)
    `);

    const seedAll = database.transaction(() => {
      seed.run({ name: "Alice Admin",    email: "alice@example.com",   role: "admin",    status: "active", api_key: "key-admin-alice-001"    });
      seed.run({ name: "Bob Analyst",    email: "bob@example.com",     role: "analyst",  status: "active", api_key: "key-analyst-bob-002"    });
      seed.run({ name: "Carol Viewer",   email: "carol@example.com",   role: "viewer",   status: "active", api_key: "key-viewer-carol-003"   });
      seed.run({ name: "Dave Inactive",  email: "dave@example.com",    role: "analyst",  status: "inactive", api_key: "key-analyst-dave-004" });
    });
    seedAll();

    // Seed some sample records
    const recSeed = database.prepare(`
      INSERT INTO records (amount, type, category, date, notes, created_by)
      VALUES (@amount, @type, @category, @date, @notes, @created_by)
    `);
    const seedRecs = database.transaction(() => {
      const rows = [
        { amount: 5000, type: "income",  category: "Salary",      date: "2026-03-01", notes: "March salary",          created_by: 1 },
        { amount: 1200, type: "expense", category: "Rent",         date: "2026-03-02", notes: "Monthly rent",           created_by: 1 },
        { amount: 300,  type: "expense", category: "Utilities",    date: "2026-03-05", notes: "Electricity bill",       created_by: 1 },
        { amount: 800,  type: "income",  category: "Freelance",    date: "2026-03-10", notes: "Design project",         created_by: 1 },
        { amount: 150,  type: "expense", category: "Groceries",    date: "2026-03-12", notes: "Weekly groceries",       created_by: 1 },
        { amount: 2000, type: "income",  category: "Consulting",   date: "2026-03-15", notes: "Backend consulting",     created_by: 1 },
        { amount: 500,  type: "expense", category: "Travel",       date: "2026-03-18", notes: "Flight tickets",         created_by: 1 },
        { amount: 4800, type: "income",  category: "Salary",       date: "2026-04-01", notes: "April salary",          created_by: 1 },
        { amount: 1200, type: "expense", category: "Rent",         date: "2026-04-02", notes: "Monthly rent",           created_by: 1 },
        { amount: 250,  type: "expense", category: "Groceries",    date: "2026-04-02", notes: "Groceries run",          created_by: 1 },
      ];
      for (const r of rows) recSeed.run(r);
    });
    seedRecs();

    console.log("✅ Database seeded with demo users and records.");
  }

  console.log("✅ Database initialized.");
  return database;
}

module.exports = { getDb, initializeDatabase };
