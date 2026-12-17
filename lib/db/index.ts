import { neon } from "@neondatabase/serverless"
import { drizzle } from "drizzle-orm/neon-http"
import * as schema from "./schema"

// DATABASE_URL comes from the Neon database attached to the Vercel project (`vercel env pull` for local dev).
// Created on first use so pages that never touch the database build without it.
let instance: ReturnType<typeof drizzle<typeof schema>> | undefined

export function db() {
  if (!instance) {
    const url = process.env.DATABASE_URL
    if (!url) throw new Error("DATABASE_URL is not set")
    instance = drizzle(neon(url), { schema })
  }
  return instance
}

export * from "./schema"
