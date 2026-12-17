import { existsSync, readFileSync } from "fs"
import { join } from "path"
import matter from "gray-matter"
import { list } from "@vercel/blob"

export type Episode = { id: string; title: string; url: string; date: string; size: number }

// Episodes live in Vercel Blob under episodes/. /audio/upload stores them as
// episodes/<YYYY-MM-DD>_<timestamp>__<base64url title>.<ext> (older uploads: <timestamp>__<title>);
// anything else dropped into episodes/ (e.g. from the Vercel dashboard) uses its filename as the title.
// The date shown is, in order: content/podcast.md's `dates:` for that title, the date in the filename,
// the upload time.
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
const noon = (day: string) => `${day}T12:00:00.000Z`

export async function getEpisodes(): Promise<Episode[]> {
  // Vercel's newer Blob setup gives BLOB_STORE_ID (signed in with the deployment's OIDC token); older ones a read-write token
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) return []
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
