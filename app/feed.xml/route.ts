import { listPosts, postHref } from "@/lib/journal"
import { SITE_URL } from "@/lib/admin/posts"

// RSS for the journal and the shelf, full text, newest 50. Linked from /journal's <head>.
export const revalidate = 3600

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const cdata = (s: string) => `<![CDATA[${s.replace(/]]>/g, "]]]]><![CDATA[>")}]]>`

export async function GET() {
  const posts = await listPosts(["journal", "fiction"], { limit: 50 })
  const items = posts
    .map((p) => {
      const url = `${SITE_URL}${postHref(p)}`
      return `    <item>
      <title>${esc(p.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${p.publishedAt?.toUTCString() ?? ""}</pubDate>
      <category>${p.kind === "fiction" ? "Shelf" : "Journal"}</category>
      <description>${cdata(p.bodyHtml)}</description>
    </item>`
    })
    .join("\n")

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Parker Demelia</title>
    <link>${SITE_URL}/journal</link>
    <description>Journal entries, essays, poems and short fiction by Parker Demelia.</description>
    <language>en-us</language>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } })
}
