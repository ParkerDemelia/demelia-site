import { NextResponse } from "next/server"
import { and, inArray, isNull, sql } from "drizzle-orm"
import { db, posts } from "@/lib/db"
import { refreshSite, STATUSES } from "@/lib/admin/posts"

// Set the status of several posts at once (the import review's "Publish").
// A post going public without a date gets today's.
export async function POST(request: Request) {
  const { ids, status } = await request.json().catch(() => ({}))
  if (!Array.isArray(ids) || !ids.every(Number.isInteger) || !STATUSES.includes(status))
    return NextResponse.json({ error: "Bad request" }, { status: 400 })
  if (!ids.length) return NextResponse.json({ updated: 0 })

  const rows = await db()
    .update(posts)
    .set({ status, updatedAt: new Date() })
    .where(inArray(posts.id, ids))
    .returning({ id: posts.id })
  if (["published", "unlisted"].includes(status))
    await db()
      .update(posts)
      .set({ publishedAt: sql`now()` })
      .where(and(inArray(posts.id, ids), isNull(posts.publishedAt)))
  refreshSite(status)
  return NextResponse.json({ updated: rows.length })
}
