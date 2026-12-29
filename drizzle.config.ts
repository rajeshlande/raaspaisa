// Drizzle config, kept for type tooling only. Migrations are NOT generated
// from here: db/schema.sql is the single source of truth. Do not add a
// migrations output directory, which would create a second history.
export default {
  schema: "./db/schema.ts",
  dialect: "postgresql",
} as const;
