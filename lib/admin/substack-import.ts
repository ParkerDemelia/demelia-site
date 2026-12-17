import { put } from "@vercel/blob"
import { isNotNull } from "drizzle-orm"
import { db, posts, type PostKind } from "@/lib/db"
import { cleanPost, SUBSTACK } from "@/lib/posts"
import { cleanBody, uniqueSlug } from "@/lib/admin/posts"

// One-time move of the Substack posts into the site's database (docs/admin-plan.md, phase 3).
// Safe to run again: posts already imported (matched by substack_url) are skipped. Everything comes in
// as a draft with a suggested kind, labels and series, to approve on /admin/import.

type Sorting = { kind?: PostKind; labels?: string[]; series?: string }

// The sort agreed on 2026-12-17. Anything not listed is a plain journal entry.
const SORT: Record<string, Sorting> = {
  "a-foot-in-the-door": { kind: "fiction" },
  "dos-extranos": { labels: ["poem"] },
  "to-the-girl-in-seat-4b": { labels: ["poem"] },
  "the-forks-that-fall": { labels: ["essay"] },
  "bike-man-baptiste": { labels: ["essay"] },
  dreams: { labels: ["essay"] },
  "all-in": { labels: ["essay"] },
  ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`habitat-highlights-${n}`, { series: "Habitat Highlights" }])),
}

type ArchiveEntry = { slug: string; title?: string; canonical_url?: string; audience?: string }
type FullPost = {
  slug: string
  title: string
  subtitle?: string | null
  post_date: string
  canonical_url?: string
  cover_image?: string | null
  body_html?: string | null
}

const UA = { "User-Agent": "Mozilla/5.0 (compatible; parkerdemelia.com importer)" }

async function json<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: UA, cache: "no-store" })
  if (!res.ok) throw new Error(`${res.status} from ${url}`)
  return res.json() as Promise<T>
}

// Every post in the archive (the RSS feed stops at 20)
export async function listSubstack(): Promise<ArchiveEntry[]> {
  const found: ArchiveEntry[] = []
  let cursor: string | undefined
  for (let page = 0; page < 40; page++) {
    const data = await json<{ posts?: ArchiveEntry[]; nextCursor?: string }>(
      `${SUBSTACK}/api/v1/archive?sort=new&limit=25${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`,
    )
    found.push(...(data.posts ?? []))
    cursor = data.nextCursor
    if (!cursor || !data.posts?.length) break
  }
  return found.filter((p) => p.slug && p.audience !== "only_paid")
}

// substackcdn.com/image/fetch/<options>/<encoded original> → the original file
const original = (url: string) => {
  const m = url.match(/^https:\/\/substackcdn\.com\/image\/fetch\/[^/]+\/(https?%3A.+)$/)
  return m ? decodeURIComponent(m[1]) : url
}

async function copyImage(url: string, name: string) {
  const res = await fetch(original(url), { headers: UA })
  if (!res.ok) throw new Error(`image ${res.status}: ${url}`)
  const type = res.headers.get("content-type") ?? "image/jpeg"
  const ext = (type.split("/")[1] ?? "jpg").replace("jpeg", "jpg").replace(/[^a-z0-9]/g, "")
  const blob = await put(`images/substack/${name}.${ext}`, Buffer.from(await res.arrayBuffer()), {
    access: "public",
    contentType: type,
    addRandomSuffix: false,
    allowOverwrite: true,
  })
  return blob.url
}

const letters = (s: string) => s.toLowerCase().replace(/&[^;\s]+;|[^a-z0-9]/g, "")

// Substack fills the subtitle with the opening line or a date when it's left blank; keep only real ones
function realSubtitle(subtitle: string | null | undefined, body: string) {
  const s = subtitle?.trim()
  if (!s) return null
  if (/\d{1,2}\/\d{1,2}\/\d{2,4}/.test(s)) return null
  if (letters(body.replace(/<[^>]+>/g, " ")).startsWith(letters(s))) return null
  return s
}

export type ImportResult = { imported: string[]; skipped: number; failed: { slug: string; error: string }[] }

export async function importSubstack(): Promise<ImportResult> {
  const done = new Set(
    (await db().select({ url: posts.substackUrl }).from(posts).where(isNotNull(posts.substackUrl))).map((r) => r.url),
  )
  const result: ImportResult = { imported: [], skipped: 0, failed: [] }

  for (const entry of await listSubstack()) {
    const substackUrl = entry.canonical_url ?? `${SUBSTACK}/p/${entry.slug}`
    if (done.has(substackUrl)) {
      result.skipped++
      continue
    }
    try {
      const p = await json<FullPost>(`${SUBSTACK}/api/v1/posts/${encodeURIComponent(entry.slug)}`)
      // Substack wraps each photo in a link to the full-size file on its CDN; keep just the photo
      let html = cleanPost(p.body_html ?? "").replace(
        /<a [^>]*href="https:\/\/(?:substackcdn\.com|substack-post-media\.s3\.amazonaws\.com)\/[^"]*"[^>]*>\s*(<img[^>]*>)\s*<\/a>/g,
        "$1",
      )

      // copy inline images into Blob, so nothing depends on Substack's CDN
      const srcs = [...new Set([...html.matchAll(/<img[^>]+src="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&")))]
      for (const [i, src] of srcs.entries()) {
        const url = await copyImage(src, `${p.slug}-${i + 1}`)
        html = html.split(src).join(url).split(src.replace(/&/g, "&amp;")).join(url)
      }
      const cover = p.cover_image ? await copyImage(p.cover_image, `${p.slug}-cover`) : null
      const body = cleanBody(html)
      const sort = SORT[p.slug] ?? {}
      const kind = sort.kind ?? "journal"

      await db()
        .insert(posts)
        .values({
          kind,
          // keeps the Substack address (for redirects) unless a post here already has it
          slug: await uniqueSlug(kind, p.slug),
          title: p.title.trim(),
          subtitle: realSubtitle(p.subtitle, body),
          bodyHtml: body,
          status: "draft",
          publishedAt: new Date(p.post_date),
          series: sort.series ?? null,
          labels: sort.labels ?? [],
          cover,
          substackUrl,
        })
      result.imported.push(p.slug)
    } catch (e) {
      result.failed.push({ slug: entry.slug, error: (e as Error).message })
    }
  }
  return result
}
