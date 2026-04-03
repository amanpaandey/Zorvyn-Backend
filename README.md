# Finance Data Processing and Access Control Backend

A RESTful backend for a finance dashboard system with role-based access control, financial record management, and aggregated analytics — built with **Express.js (JavaScript)** and **SQLite** via `better-sqlite3`.

---

## Tech Stack

| Layer        | Choice                  | Reason                                              |
|--------------|-------------------------|-----------------------------------------------------|
| Runtime      | Node.js + Express.js    | Lightweight, widely used, excellent ecosystem       |
| Database     | SQLite (`better-sqlite3`) | Zero-config persistence, perfect for assignment scope |
| Auth         | Mock API-key (header)   | Simulates real auth without OAuth complexity         |
| API Docs     | Swagger UI (OpenAPI 3)  | Interactive, self-documenting, easy to explore       |

---

## Project Structure

```
├── server.js                  # App entry point, middleware wiring, server start
├── package.json
├── swagger.js                 # OpenAPI 3 spec + Swagger UI setup
├── config/
│   └── database.js            # SQLite init, schema creation, seed data
├── middleware/
│   ├── auth.js                # authenticate() + authorize(...roles) guards
│   └── errorHandler.js        # Centralized 4-arg Express error handler
├── routes/
│   ├── users.js               # /api/users
│   ├── records.js             # /api/records
│   └── dashboard.js           # /api/dashboard
└── controllers/
    ├── userController.js      # User CRUD logic
    ├── recordController.js    # Record CRUD + filtering + soft delete
    └── dashboardController.js # Analytics aggregations
```

---

## Setup & Run

```bash
# 1. Install dependencies
npm install

# 2. Start server
npm start

# 3. (Optional) Auto-reload during development
npm run dev
```

The server starts on **http://localhost:3000** by default.  
Set `PORT=<number>` environment variable to change it.

---

## API Documentation

Interactive Swagger UI: **http://localhost:3000/api-docs**  
Raw OpenAPI JSON: **http://localhost:3000/api-docs.json**

---

## Authentication

All `/api/*` routes require the `x-api-key` header.  
The database is seeded with three demo users:

| Role    | Name          | API Key                  |
|---------|---------------|--------------------------|
| Admin   | Alice Admin   | `key-admin-alice-001`    |
| Analyst | Bob Analyst   | `key-analyst-bob-002`    |
| Viewer  | Carol Viewer  | `key-viewer-carol-003`   |

> **Note:** A fourth seeded user (Dave) is `inactive` to demonstrate account suspension.

---

## Role Permissions

| Endpoint                     | Viewer | Analyst | Admin |
|------------------------------|:------:|:-------:|:-----:|
| `GET /dashboard/summary`     | ✅     | ✅      | ✅    |
| `GET /dashboard/*`           | ❌     | ✅      | ✅    |
| `GET /records`               | ❌     | ✅      | ✅    |
| `POST/PATCH/DELETE /records` | ❌     | ❌      | ✅    |
| `GET/POST/PATCH/DELETE /users` | ❌  | ❌      | ✅    |

---

## API Reference

### Users (`/api/users`) — Admin only

| Method   | Path         | Description                              |
|----------|--------------|------------------------------------------|
| `GET`    | `/users`     | List all users                           |
| `GET`    | `/users/:id` | Get a single user                        |
| `POST`   | `/users`     | Create user — returns one-time API key   |
| `PATCH`  | `/users/:id` | Update name, role, or status             |
| `DELETE` | `/users/:id` | Hard delete (cannot delete self)         |

### Records (`/api/records`)

| Method   | Path           | Role           | Description                              |
|----------|----------------|----------------|------------------------------------------|
| `GET`    | `/records`     | Analyst, Admin | List with filters + pagination           |
| `GET`    | `/records/:id` | Analyst, Admin | Single record                            |
| `POST`   | `/records`     | Admin          | Create record                            |
| `PATCH`  | `/records/:id` | Admin          | Partial update                           |
| `DELETE` | `/records/:id` | Admin          | Soft delete (sets `deleted = 1`)         |

**Record filters (query params):**
- `type` — `income` or `expense`
- `category` — case-insensitive match
- `date_from` / `date_to` — `YYYY-MM-DD`
- `page`, `limit` — pagination (max 100 per page)

### Dashboard (`/api/dashboard`)

| Method | Path                          | Role           | Description                        |
|--------|-------------------------------|----------------|------------------------------------|
| `GET`  | `/dashboard/summary`          | All            | Total income, expenses, net balance|
| `GET`  | `/dashboard/category-totals`  | Analyst, Admin | Totals by category + type          |
| `GET`  | `/dashboard/monthly-trends`   | Analyst, Admin | Monthly income vs expenses         |
| `GET`  | `/dashboard/weekly-trends`    | Analyst, Admin | Weekly income vs expenses          |
| `GET`  | `/dashboard/recent-activity`  | Analyst, Admin | Last N records (`?limit=10`)       |

---

## Design Decisions & Assumptions

1. **Mock auth via API keys** — Real-world systems would use JWT or OAuth. API keys are a clean stand-in that still demonstrate per-request identity resolution and role enforcement.

2. **Soft deletes for records** — Financial records should never be fully erased for audit trail integrity. A `deleted` boolean flag excludes them from all queries while preserving history.

3. **SQLite with WAL mode** — WAL (Write-Ahead Logging) allows concurrent reads alongside writes, which is a sensible default even for local/embedded databases.

4. **Foreign keys enforced** — `PRAGMA foreign_keys = ON` ensures `records.created_by` always references a valid user.

5. **Single centralized error handler** — All controllers call `next(err)`, keeping route handlers clean and all error-format decisions in one place.

6. **Viewer role sees only the summary** — Viewers are stakeholders who need high-level numbers but not raw transaction data.

7. **API key returned only at creation** — Mimics real-world secret management: the key cannot be retrieved later, only rotated (by an admin).

---

## Optional Enhancements Included

- ✅ Soft delete for records
- ✅ Pagination for record listing
- ✅ Filtering by type, category, and date range
- ✅ Full OpenAPI 3 documentation with Swagger UI
- ✅ Seeded demo data for immediate testing

---

## Quick curl Examples

```bash
# Summary (viewer)
curl http://localhost:3000/api/dashboard/summary \
  -H "x-api-key: key-viewer-carol-003"

# List records (analyst)
curl "http://localhost:3000/api/records?type=expense&page=1&limit=5" \
  -H "x-api-key: key-analyst-bob-002"

# Create record (admin)
curl -X POST http://localhost:3000/api/records \
  -H "x-api-key: key-admin-alice-001" \
  -H "Content-Type: application/json" \
  -d '{"amount":3000,"type":"income","category":"Freelance","date":"2026-04-02","notes":"Design work"}'

# Monthly trends (analyst)
curl "http://localhost:3000/api/dashboard/monthly-trends?year=2026" \
  -H "x-api-key: key-analyst-bob-002"

# Attempt forbidden action (viewer trying to list records)
curl http://localhost:3000/api/records \
  -H "x-api-key: key-viewer-carol-003"
# → 403 Forbidden
```
