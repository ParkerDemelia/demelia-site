import { NextResponse } from "next/server"
import { db, episodes } from "@/lib/db"
import { noon, uniqueEpisodeSlug } from "@/lib/audio"
import { refreshEpisodes } from "@/lib/admin/episodes"

// After an upload finishes in /admin/episodes: { blobPath, url, size, title, date: "YYYY-MM-DD" }
export async function POST(request: Request) {
  const b = await request.json().catch(() => ({}))
  const title = typeof b.title === "string" ? b.title.trim().slice(0, 300) : ""
  if (typeof b.blobPath !== "string" || !/^episodes\/[^/]+$/.test(b.blobPath)) return NextResponse.json({ error: "Bad file" }, { status: 400 })
  if (typeof b.url !== "string" || !b.url.startsWith("https://")) return NextResponse.json({ error: "Bad URL" }, { status: 400 })
  if (!title) return NextResponse.json({ error: "Give the episode a title" }, { status: 400 })
  const day = typeof b.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.date) ? b.date : new Date().toISOString().slice(0, 10)
  const [row] = await db()
    .insert(episodes)
    .values({
      blobPath: b.blobPath,
      url: b.url,
      size: Number(b.size) || 0,
      title,
      slug: await uniqueEpisodeSlug(title),
      date: new Date(noon(day)),
    })
    .returning({ id: episodes.id })
  refreshEpisodes()
  return NextResponse.json({ id: row.id })
}
