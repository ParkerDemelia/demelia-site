import { and, asc, desc, eq, gt, inArray, lt, lte, or, sql } from "drizzle-orm"
import { db, posts, type PostKind } from "@/lib/db"

// What readers see of the posts table (written in /admin). A post is public when it's published, or
// scheduled and its date has come. Unlisted posts open by their address but are never listed.
// Drafts and private posts never show.

export type PublicPost = typeof posts.$inferSelect

const listed = () =>
  and(
    or(eq(posts.status, "published"), eq(posts.status, "scheduled")),
    lte(posts.publishedAt, sql`now()`),
  )

const reachable = () =>
  or(listed(), and(eq(posts.status, "unlisted"), lte(posts.publishedAt, sql`now()`)))

export const postHref = (p: { kind: PostKind; slug: string }) => `${p.kind === "fiction" ? "/shelf" : "/journal"}/${p.slug}`

// The listing pages must never take the site down: an unreachable database reads as "no posts".
async function safe<T>(q: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await q()
  } catch (e) {
    console.error("[journal] database error:", (e as Error).message)
    return fallback
  }
}

export type JournalFilter = { label?: string; series?: string }

export function listPosts(kinds: PostKind[], opts: JournalFilter & { limit?: number; offset?: number } = {}) {
  return safe(
    () =>
      db()
        .select()
        .from(posts)
        .where(
          and(
            listed(),
            inArray(posts.kind, kinds),
            opts.label ? sql`${opts.label} = any(${posts.labels})` : undefined,
            opts.series ? eq(posts.series, opts.series) : undefined,
          ),
        )
        .orderBy(desc(posts.publishedAt), desc(posts.id))
        .limit(opts.limit ?? 1000)
        .offset(opts.offset ?? 0),
    [] as PublicPost[],
  )
}

export function countPosts(kind: PostKind, opts: JournalFilter = {}) {
  return safe(async () => {
    const [row] = await db()
      .select({ n: sql<number>`count(*)::int` })
      .from(posts)
      .where(
        and(
          listed(),
          eq(posts.kind, kind),
          opts.label ? sql`${opts.label} = any(${posts.labels})` : undefined,
          opts.series ? eq(posts.series, opts.series) : undefined,
        ),
      )
    return row?.n ?? 0
  }, 0)
}

// The labels and series in use on listed journal entries, for the filter row
export function journalTopics() {
  return safe(async () => {
    const rows = await db().select({ labels: posts.labels, series: posts.series }).from(posts).where(and(listed(), eq(posts.kind, "journal")))
    const count = (xs: string[]) => [...xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())]
    return {
      labels: count(rows.flatMap((r) => r.labels)).sort((a, b) => b[1] - a[1]),
      series: count(rows.flatMap((r) => (r.series ? [r.series] : []))).sort((a, b) => b[1] - a[1]),
    }
  }, { labels: [] as [string, number][], series: [] as [string, number][] })
}

export async function getPublicPost(kind: PostKind, slug: string) {
  const [post] = await db()
    .select()
    .from(posts)
    .where(and(reachable(), eq(posts.kind, kind), eq(posts.slug, slug)))
    .limit(1)
  return post
}

// The post of the other kind with this address, so /journal/<fiction-slug> can send readers to the shelf
export async function findAnyKind(slug: string) {
  const [post] = await db().select({ kind: posts.kind, slug: posts.slug }).from(posts).where(and(reachable(), eq(posts.slug, slug))).limit(1)
  return post
}

// The listed neighbours of a post of the same kind: older is the one you'd read next going down the journal
export async function neighbours(post: PublicPost) {
  if (!post.publishedAt) return { older: undefined, newer: undefined }
  const base = and(listed(), eq(posts.kind, post.kind))
  const pick = { title: posts.title, slug: posts.slug, kind: posts.kind }
  const [[older], [newer]] = await Promise.all([
    db().select(pick).from(posts).where(and(base, lt(posts.publishedAt, post.publishedAt))).orderBy(desc(posts.publishedAt)).limit(1),
    db().select(pick).from(posts).where(and(base, gt(posts.publishedAt, post.publishedAt))).orderBy(asc(posts.publishedAt)).limit(1),
  ])
  return { older, newer }
}

export const plainText = (html: string) =>
  html
    .replace(/<\/?(a|em|strong|b|i|s|code|span)\b[^>]*>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;|&lsquo;/g, "'")
    .replace(/&quot;|&ldquo;|&rdquo;/g, '"')
    .replace(/\s+/g, " ")
    .trim()

export const excerpt = (html: string, max = 180) => {
  const t = plainText(html)
  return t.length <= max ? t : `${t.slice(0, max).replace(/\s+\S*$/, "")}…`
}

export const dateLabel = (d: Date | null) =>
  d ? d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) : ""

export const readingYear = (d: Date | null) => (d ? String(d.getUTCFullYear()) : "")
