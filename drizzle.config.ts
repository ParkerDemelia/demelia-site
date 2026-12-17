import { defineConfig } from "drizzle-kit"

// drizzle-kit doesn't read .env.local itself (that's Next); `vercel env pull` puts DATABASE_URL there
try {
  process.loadEnvFile(".env.local")
} catch {}

// pnpm db:generate writes SQL to drizzle/ from lib/db/schema.ts; pnpm db:migrate applies it to DATABASE_URL.
export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
})
