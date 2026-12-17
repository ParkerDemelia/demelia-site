import { NextResponse } from "next/server"
import { eq, sql } from "drizzle-orm"
import { db, episodes } from "@/lib/db"
import { noon, uniqueEpisodeSlug } from "@/lib/audio"
import { cleanNotes, isHttpUrl, refreshEpisodes } from "@/lib/admin/episodes"

type Params = { params: { id: string } }

// Autosave from the episode editor. Only the fields sent are changed.
export async function PATCH(request: Request, { params }: Params) {
  const id = Number(params.id)
  const b = await request.json().catch(() => ({}))
  const set: Partial<typeof episodes.$inferInsert> = {}
  if (typeof b.title === "string") set.title = b.title.trim().slice(0, 300) || "Untitled episode"
  if (typeof b.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.date)) set.date = new Date(noon(b.date))
  if (typeof b.slug === "string") set.slug = await uniqueEpisodeSlug(b.slug || set.title || "episode", id)
  if (typeof b.notes === "string") set.notes = cleanNotes(b.notes) || null
  if (typeof b.takeaways === "string") set.takeaways = b.takeaways.slice(0, 20000) || null
  if (typeof b.summary === "string") set.summary = b.summary.trim().slice(0, 2000) || null
  if (typeof b.transcript === "string") set.transcript = b.transcript.slice(0, 1_000_000) || null
  if (typeof b.youtubeUrl === "string") {
    const u = b.youtubeUrl.trim()
    if (u && !isHttpUrl(u)) return NextResponse.json({ error: "That YouTube link doesn't look right" }, { status: 400 })
    set.youtubeUrl = u || null
  }
  if (typeof b.hidden === "boolean") set.hidden = b.hidden
  const [row] = await db()
    .update(episodes)
    .set({ ...set, updatedAt: sql`now()` })
    .where(eq(episodes.id, id))
    .returning()
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 })
  refreshEpisodes()
  return NextResponse.json(row)
}
