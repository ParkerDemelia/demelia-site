import { existsSync, readFileSync } from "fs"
import { join } from "path"
import matter from "gray-matter"
import { list } from "@vercel/blob"
import { and, desc, eq, ne } from "drizzle-orm"
import { db, episodes } from "@/lib/db"

export type Episode = {
  id: string
  title: string
  url: string
  date: string
  size: number
  slug?: string
  notes?: string | null
  takeaways?: string | null
  summary?: string | null
  youtubeUrl?: string | null
  transcript?: string | null
}

// Episode audio lives in Vercel Blob under episodes/; what readers see about each one (title, date, show
// notes, takeaways, transcript) lives in the episodes table and is edited in /admin/episodes.
// Uploads are named episodes/<YYYY-MM-DD>_<timestamp>__<base64url title>.<ext> (older ones <timestamp>__<title>);
// anything else in episodes/ uses its filename as the title. syncEpisodes() copies files the table doesn't
// know yet into it, taking the date from content/podcast.md's `dates:` (the old override list), the
// filename, or the upload time.
export function parseTitle(pathname: string) {
  const base = pathname.replace(/^episodes\//, "").replace(/\.[^.]+$/, "")
  const [, encoded] = base.split("__")
  if (encoded) {
    try {
      return Buffer.from(encoded, "base64url").toString("utf8")
    } catch {}
  }
  return base.replace(/[-_]+/g, " ")
}

// "2026-12-10" from the filename, if the upload page put one there
export function parseDate(pathname: string) {
  return pathname.replace(/^episodes\//, "").match(/^(\d{4}-\d{2}-\d{2})_/)?.[1]
}

function dateOverrides(): Record<string, string> {
  const p = join(process.cwd(), "content", "podcast.md")
  if (!existsSync(p)) return {}
  const dates = matter(readFileSync(p, "utf-8")).data.dates
  if (!dates || typeof dates !== "object") return {}
  return Object.fromEntries(
    Object.entries(dates as Record<string, unknown>).map(([title, d]) => [
      title.trim().toLowerCase(),
      d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10),
    ]),
  )
}

// noon UTC, so the day doesn't slip in US time zones
export const noon = (day: string) => `${day}T12:00:00.000Z`

export const episodeSlug = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "episode"

// The first slug no other episode has: base, base-2, base-3…
export async function uniqueEpisodeSlug(base: string, exceptId?: number) {
  const root = episodeSlug(base)
  for (let n = 1; ; n++) {
    const slug = n === 1 ? root : `${root}-${n}`
    const taken = await db()
      .select({ id: episodes.id })
      .from(episodes)
      .where(and(eq(episodes.slug, slug), exceptId ? ne(episodes.id, exceptId) : undefined))
      .limit(1)
    if (!taken.length) return slug
  }
}

const hasBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID)

// Every audio file in Blob, as the old file-only setup saw it
async function blobEpisodes(): Promise<Episode[]> {
  // Vercel's newer Blob setup gives BLOB_STORE_ID (signed in with the deployment's OIDC token); older ones a read-write token
  if (!hasBlob()) return []
  const { blobs } = await list({ prefix: "episodes/", limit: 1000 }).catch((e) => {
    console.error("Blob list failed:", e)
    return { blobs: [] as Awaited<ReturnType<typeof list>>["blobs"] }
  })
  const overrides = dateOverrides()
  return blobs
    .filter((b) => b.size > 0)
    .map((b) => {
      const title = parseTitle(b.pathname)
      const day = overrides[title.trim().toLowerCase()] ?? parseDate(b.pathname)
      return { id: b.pathname, title, url: b.url, date: day ? noon(day) : b.uploadedAt.toISOString(), size: b.size }
    })
    .sort((a, b) => b.date.localeCompare(a.date))
}

// Adds audio files the table doesn't have yet (uploaded before /admin/episodes, or dropped into Blob by
// hand). Never changes or removes a row. Returns how many were added.
export async function syncEpisodes() {
  const files = await blobEpisodes()
  if (!files.length) return 0
  const known = new Set((await db().select({ blobPath: episodes.blobPath }).from(episodes)).map((r) => r.blobPath))
  let added = 0
  // oldest first, so the first episode gets the plain slug
  for (const f of [...files].reverse()) {
    if (known.has(f.id)) continue
    const rows = await db()
      .insert(episodes)
      .values({ blobPath: f.id, url: f.url, size: f.size, title: f.title, slug: await uniqueEpisodeSlug(f.title), date: new Date(f.date) })
      .onConflictDoNothing()
      .returning({ id: episodes.id })
    added += rows.length
  }
  return added
}

type Row = typeof episodes.$inferSelect
export const toEpisode = (r: Row): Episode => ({
  id: r.blobPath,
  title: r.title,
  url: r.url,
  date: r.date.toISOString(),
  size: r.size,
  slug: r.slug,
  notes: r.notes,
  takeaways: r.takeaways,
  summary: r.summary,
  youtubeUrl: r.youtubeUrl,
  transcript: r.transcript,
})

// Episodes readers see, newest first. Until the table has been filled (the first visit to
// /admin/episodes does that), this falls back to listing Blob directly, as the site did before.
export async function getEpisodes(): Promise<Episode[]> {
  try {
    const rows = await db().select().from(episodes).orderBy(desc(episodes.date))
    if (rows.length) return rows.filter((r) => !r.hidden && r.url).map(toEpisode)
  } catch (e) {
    console.error("Episodes query failed:", e)
  }
  return blobEpisodes()
}

export async function getEpisode(slug: string) {
  try {
    const [row] = await db().select().from(episodes).where(and(eq(episodes.slug, slug), eq(episodes.hidden, false))).limit(1)
    return row ? toEpisode(row) : null
  } catch {
    return null
  }
}

// Takeaways are written one per line
export const takeawayList = (t?: string | null) =>
  (t ?? "")
    .split("\n")
    .map((l) => l.replace(/^\s*[-*•]\s*/, "").trim())
    .filter(Boolean)

