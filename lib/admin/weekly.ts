import { and, desc, eq } from "drizzle-orm"
import { db, episodes } from "@/lib/db"
import { takeawayList } from "@/lib/audio"
import { excerpt, listPosts, postHref, plainText } from "@/lib/journal"
import { SITE_URL } from "@/lib/admin/posts"

const esc = (s: string) => s.replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c]!)

// The weekly email, filled in as a draft for Parker to edit before sending:
//   a note from Parker → this week's episode (show notes, listen links, key takeaways) → new writing.
// Built from the given episode (or the newest one) and journal/shelf posts from the last 8 days.
export async function weeklyDraft(episodeId?: number) {
  const [ep] = await db()
    .select()
    .from(episodes)
    .where(and(eq(episodes.hidden, false), episodeId ? eq(episodes.id, episodeId) : undefined))
    .orderBy(desc(episodes.date))
    .limit(1)
  const since = Date.now() - 8 * 24 * 3600 * 1000
  const writing = (await listPosts(["journal", "fiction"], { limit: 10 })).filter((p) => (p.publishedAt?.getTime() ?? 0) >= since)

  const parts: string[] = ["<p>Hi friends,</p>", "<p>A few lines from me this week: write them here.</p>"]

  if (ep) {
    const url = `${SITE_URL}/audio/${ep.slug}`
    const takeaways = takeawayList(ep.takeaways)
    parts.push(
      "<h2>This week's episode</h2>",
      `<h3><a href="${url}">${esc(ep.title)}</a></h3>`,
      ep.notes?.trim() ? ep.notes : "<p>What the episode is about, in a few lines.</p>",
      `<p><a href="${url}">Listen on parkerdemelia.com</a>${ep.youtubeUrl ? ` · <a href="${esc(ep.youtubeUrl)}">Watch on YouTube</a>` : ""}</p>`,
      "<h3>Key takeaways</h3>",
      `<ul>${(takeaways.length ? takeaways : ["A takeaway from the episode"]).map((t) => `<li><p>${esc(t)}</p></li>`).join("")}</ul>`,
    )
  }

  if (writing.length) {
    parts.push("<h2>New writing</h2>")
    for (const p of writing) {
      parts.push(`<h3><a href="${SITE_URL}${postHref(p)}">${esc(p.title || "Untitled")}</a></h3>`, `<p>${esc(p.subtitle || excerpt(p.bodyHtml, 220))}</p>`)
    }
  }

  const first = ep ? takeawayList(ep.takeaways)[0] ?? plainText(ep.notes ?? "") : writing[0] ? excerpt(writing[0].bodyHtml, 140) : ""
  return {
    subject: ep ? `This week: ${ep.title}` : "This week",
    preview: first.slice(0, 160) || null,
    bodyHtml: parts.join(""),
  }
}
