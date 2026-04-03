const express = require("express");
const { initializeDatabase } = require("./config/database");
const errorHandler = require("./middleware/errorHandler");
const setupSwagger = require("./swagger");

// ── Bootstrap ──────────────────────────────────────────────────────────────────
initializeDatabase();

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Core middleware ────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ── OpenAPI docs ──────────────────────────────────────────────────────────────
setupSwagger(app);

// ── Routes ────────────────────────────────────────────────────────────────────
app.use("/api/users",     require("./routes/users"));
app.use("/api/records",   require("./routes/records"));
app.use("/api/dashboard", require("./routes/dashboard"));

// Health check (public, no auth)
app.get("/health", (req, res) =>
  res.json({ status: "ok", timestamp: new Date().toISOString() })
);

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({ error: "Not Found", message: `Route ${req.method} ${req.path} does not exist.` });
});

// Centralized error handler (must be last)
app.use(errorHandler);

// ── Start ──────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Finance API running on http://localhost:${PORT}`);
  console.log(`📄 API Docs: http://localhost:${PORT}/api-docs\n`);
  console.log("Demo API keys:");
  console.log("  Admin   → key-admin-alice-001");
  console.log("  Analyst → key-analyst-bob-002");
  console.log("  Viewer  → key-viewer-carol-003\n");
});

module.exports = app;
