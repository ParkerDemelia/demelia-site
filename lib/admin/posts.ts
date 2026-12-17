import { revalidatePath } from "next/cache"
import sanitizeHtml from "sanitize-html"
import { and, eq, ne } from "drizzle-orm"
import { db, posts, type PostKind, type PostStatus } from "@/lib/db"

// The address the site is served from (Vercel redirects the bare domain here)
export const SITE_URL = "https://www.parkerdemelia.com"
export const KINDS: PostKind[] = ["journal", "fiction"]
export const STATUSES: PostStatus[] = ["draft", "scheduled", "published", "unlisted", "private"]
export const KIND_LABEL: Record<PostKind, string> = { journal: "Journal", fiction: "Shelf" }

// Where a post lives on the site (the pages themselves come in phase 4)
export const postPath = (kind: PostKind, slug: string) => `/${kind === "fiction" ? "shelf" : "journal"}/${slug}`

export const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "untitled"

// The first free slug for this kind: base, base-2, base-3…
export async function uniqueSlug(kind: PostKind, base: string, exceptId?: number) {
  const root = slugify(base)
  for (let n = 1; ; n++) {
    const slug = n === 1 ? root : `${root}-${n}`
    const taken = await db()
      .select({ id: posts.id })
      .from(posts)
      .where(and(eq(posts.kind, kind), eq(posts.slug, slug), exceptId ? ne(posts.id, exceptId) : undefined))
      .limit(1)
    if (!taken.length) return slug
  }
}

// What the editor (or an import) is allowed to store. Same shape as the Substack cleaner in lib/posts.ts.
export function cleanBody(html: string) {
  const clean = sanitizeHtml(html, {
    allowedTags: ["p", "br", "hr", "h2", "h3", "h4", "blockquote", "ul", "ol", "li", "a", "em", "strong", "b", "i", "s", "u", "code", "pre", "figure", "figcaption", "img"],
    allowedAttributes: { a: ["href"], img: ["src", "alt", "width", "height"] },
    allowedSchemes: ["https", "http", "mailto"],
    allowedSchemesByTag: { img: ["https"] },
    transformTags: { h1: "h2" },
  })
  // the editor always leaves an empty paragraph at the end
  return clean.replace(/(<p>\s*<\/p>\s*)+$/, "")
}

// A Postgres timestamp column, from what the editor sends (an ISO string or "")
export const toDate = (v: unknown) => {
  if (typeof v !== "string" || !v) return null
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? null : d
}

// Readers see published, scheduled and unlisted posts. When one of those changes (or a post stops being
// one), refresh every page that may show it: the journal, the shelf, the home page, the archive, the feed.
const SEEN = ["published", "scheduled", "unlisted"]
export function refreshSite(...statuses: (string | null | undefined)[]) {
  if (statuses.some((s) => s && SEEN.includes(s))) revalidatePath("/", "layout")
}
