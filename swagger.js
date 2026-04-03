const swaggerUi = require("swagger-ui-express");

const swaggerDocument = {
  openapi: "3.0.3",
  info: {
    title: "Finance Data Processing & Access Control API",
    version: "1.0.0",
    description:
      "Backend API for a finance dashboard supporting role-based access control (viewer, analyst, admin), financial record management, and aggregated dashboard analytics.",
    contact: { name: "Aman Pandey", email: "amanpan2003@gmail.com" },
  },
  servers: [{ url: "http://localhost:3000/api", description: "Local dev server" }],

  components: {
    securitySchemes: {
      ApiKeyAuth: {
        type: "apiKey",
        in: "header",
        name: "x-api-key",
        description:
          "Demo keys — admin: `key-admin-alice-001` | analyst: `key-analyst-bob-002` | viewer: `key-viewer-carol-003`",
      },
    },

    schemas: {
      User: {
        type: "object",
        properties: {
          id:         { type: "integer", example: 1 },
          name:       { type: "string",  example: "Alice Admin" },
          email:      { type: "string",  format: "email", example: "alice@example.com" },
          role:       { type: "string",  enum: ["viewer", "analyst", "admin"] },
          status:     { type: "string",  enum: ["active", "inactive"] },
          created_at: { type: "string",  format: "date-time" },
        },
      },

      Record: {
        type: "object",
        properties: {
          id:              { type: "integer", example: 1 },
          amount:          { type: "number",  example: 1500.00 },
          type:            { type: "string",  enum: ["income", "expense"] },
          category:        { type: "string",  example: "Salary" },
          date:            { type: "string",  format: "date", example: "2026-04-01" },
          notes:           { type: "string",  example: "Monthly salary" },
          created_by:      { type: "integer", example: 1 },
          created_by_name: { type: "string",  example: "Alice Admin" },
          created_at:      { type: "string",  format: "date-time" },
          updated_at:      { type: "string",  format: "date-time" },
        },
      },

      Pagination: {
        type: "object",
        properties: {
          page:  { type: "integer" },
          limit: { type: "integer" },
          total: { type: "integer" },
          pages: { type: "integer" },
        },
      },

      Error: {
        type: "object",
        properties: {
          error:   { type: "string", example: "Forbidden" },
          message: { type: "string", example: "This action requires one of the following roles: admin." },
        },
      },
    },

    responses: {
      Unauthorized: {
        description: "Missing or invalid API key",
        content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
      },
      Forbidden: {
        description: "Insufficient role permissions",
        content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
      },
      NotFound: {
        description: "Resource not found",
        content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
      },
    },
  },

  security: [{ ApiKeyAuth: [] }],

  tags: [
    { name: "Users",     description: "User management (admin only)" },
    { name: "Records",   description: "Financial record CRUD" },
    { name: "Dashboard", description: "Aggregated analytics & insights" },
  ],

  paths: {
    // ──────────────────────────── USERS ────────────────────────────
    "/users": {
      get: {
        tags: ["Users"],
        summary: "List all users",
        description: "Returns all users. **Admin only.**",
        responses: {
          200: {
            description: "List of users",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data:  { type: "array", items: { $ref: "#/components/schemas/User" } },
                    total: { type: "integer" },
                  },
                },
              },
            },
          },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
        },
      },
      post: {
        tags: ["Users"],
        summary: "Create a new user",
        description: "Creates a user and returns their generated API key. **Admin only.** The API key is shown only once.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "email"],
                properties: {
                  name:  { type: "string", example: "Eve Example" },
                  email: { type: "string", format: "email", example: "eve@example.com" },
                  role:  { type: "string", enum: ["viewer", "analyst", "admin"], default: "viewer" },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "User created (includes api_key)" },
          400: { description: "Validation error" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          409: { description: "Email already in use" },
        },
      },
    },

    "/users/{id}": {
      parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
      get: {
        tags: ["Users"],
        summary: "Get a single user",
        responses: {
          200: { description: "User details" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          404: { $ref: "#/components/responses/NotFound" },
        },
      },
      patch: {
        tags: ["Users"],
        summary: "Update user name, role, or status",
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  name:   { type: "string" },
                  role:   { type: "string", enum: ["viewer", "analyst", "admin"] },
                  status: { type: "string", enum: ["active", "inactive"] },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Updated user" },
          400: { description: "Validation error" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          404: { $ref: "#/components/responses/NotFound" },
        },
      },
      delete: {
        tags: ["Users"],
        summary: "Delete a user",
        responses: {
          200: { description: "User deleted" },
          400: { description: "Cannot delete yourself" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          404: { $ref: "#/components/responses/NotFound" },
        },
      },
    },

    // ──────────────────────────── RECORDS ────────────────────────────
    "/records": {
      get: {
        tags: ["Records"],
        summary: "List financial records",
        description: "Supports filtering and pagination. **Analyst + Admin.**",
        parameters: [
          { name: "type",      in: "query", schema: { type: "string", enum: ["income", "expense"] } },
          { name: "category",  in: "query", schema: { type: "string" } },
          { name: "date_from", in: "query", schema: { type: "string", format: "date" } },
          { name: "date_to",   in: "query", schema: { type: "string", format: "date" } },
          { name: "page",      in: "query", schema: { type: "integer", default: 1 } },
          { name: "limit",     in: "query", schema: { type: "integer", default: 20, maximum: 100 } },
        ],
        responses: {
          200: {
            description: "Paginated list of records",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data:       { type: "array", items: { $ref: "#/components/schemas/Record" } },
                    pagination: { $ref: "#/components/schemas/Pagination" },
                  },
                },
              },
            },
          },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
        },
      },
      post: {
        tags: ["Records"],
        summary: "Create a financial record",
        description: "**Admin only.**",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["amount", "type", "category", "date"],
                properties: {
                  amount:   { type: "number",  example: 2500.00 },
                  type:     { type: "string",  enum: ["income", "expense"] },
                  category: { type: "string",  example: "Salary" },
                  date:     { type: "string",  format: "date", example: "2026-04-01" },
                  notes:    { type: "string",  example: "April paycheck" },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "Record created" },
          400: { description: "Validation error" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
        },
      },
    },

    "/records/{id}": {
      parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
      get: {
        tags: ["Records"],
        summary: "Get a single record",
        description: "**Analyst + Admin.**",
        responses: {
          200: { description: "Record details" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          404: { $ref: "#/components/responses/NotFound" },
        },
      },
      patch: {
        tags: ["Records"],
        summary: "Update a record",
        description: "All fields are optional. **Admin only.**",
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  amount:   { type: "number" },
                  type:     { type: "string", enum: ["income", "expense"] },
                  category: { type: "string" },
                  date:     { type: "string", format: "date" },
                  notes:    { type: "string" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Record updated" },
          400: { description: "Validation error" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          404: { $ref: "#/components/responses/NotFound" },
        },
      },
      delete: {
        tags: ["Records"],
        summary: "Soft-delete a record",
        description: "Marks the record as deleted; it does not appear in any listing. **Admin only.**",
        responses: {
          200: { description: "Record deleted (soft)" },
          401: { $ref: "#/components/responses/Unauthorized" },
          403: { $ref: "#/components/responses/Forbidden" },
          404: { $ref: "#/components/responses/NotFound" },
        },
      },
    },

    // ──────────────────────────── DASHBOARD ────────────────────────────
    "/dashboard/summary": {
      get: {
        tags: ["Dashboard"],
        summary: "Overall financial summary",
        description: "Total income, expenses, net balance, and record count. **All roles.**",
        responses: {
          200: {
            description: "Summary data",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "object",
                      properties: {
                        total_income:   { type: "number" },
                        total_expenses: { type: "number" },
                        net_balance:    { type: "number" },
                        total_records:  { type: "integer" },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },

    "/dashboard/category-totals": {
      get: {
        tags: ["Dashboard"],
        summary: "Totals grouped by category and type",
        description: "**Analyst + Admin.**",
        responses: { 200: { description: "Category totals" } },
      },
    },

    "/dashboard/monthly-trends": {
      get: {
        tags: ["Dashboard"],
        summary: "Monthly income vs expenses",
        description: "**Analyst + Admin.** Defaults to current year.",
        parameters: [
          { name: "year", in: "query", schema: { type: "integer", example: 2026 } },
        ],
        responses: { 200: { description: "Monthly trends" } },
      },
    },

    "/dashboard/weekly-trends": {
      get: {
        tags: ["Dashboard"],
        summary: "Weekly income vs expenses",
        description: "**Analyst + Admin.**",
        parameters: [
          { name: "year", in: "query", schema: { type: "integer", example: 2026 } },
        ],
        responses: { 200: { description: "Weekly trends" } },
      },
    },

    "/dashboard/recent-activity": {
      get: {
        tags: ["Dashboard"],
        summary: "Most recent financial records",
        description: "**Analyst + Admin.**",
        parameters: [
          { name: "limit", in: "query", schema: { type: "integer", default: 10, maximum: 50 } },
        ],
        responses: { 200: { description: "Recent records" } },
      },
    },
  },
};

function setupSwagger(app) {
  app.use(
    "/api-docs",
    swaggerUi.serve,
    swaggerUi.setup(swaggerDocument, {
      customSiteTitle: "Finance API Docs",
      swaggerOptions: { persistAuthorization: true },
    })
  );

  // Also expose the raw JSON spec
  app.get("/api-docs.json", (req, res) => res.json(swaggerDocument));
}

module.exports = setupSwagger;
