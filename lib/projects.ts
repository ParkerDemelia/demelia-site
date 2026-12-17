import { readFileSync } from "fs"
import { join } from "path"

// The small coding projects: the "## Projects" list in content/work.md (lines inside %% %% stay hidden).
//
//   - [Maine Purity Test](https://mainepuritytest.vercel.app/) {2025-06} — How Maine are you?
//
// {2025-06} or {2025-06-14} dates it on /archive. Without one, an x.com post link dates it from the
// post itself; anything else is listed undated, at the bottom.
export type Project = { name: string; href?: string; note?: string; date: string }

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/

// x.com / twitter.com status ids carry their own timestamp (ms since the Twitter epoch, shifted 22 bits).
function postDate(url?: string) {
  const id = url?.match(/(?:x|twitter)\.com\/\w+\/status\/(\d+)/)?.[1]
  if (!id) return ""
  const ms = Number(BigInt(id) >> BigInt(22)) + 1288834974657
  return new Date(ms).toISOString().slice(0, 10)
}

export function getProjects(): Project[] {
  const md = readFileSync(join(process.cwd(), "content", "work.md"), "utf8").replace(/%%[\s\S]*?%%/g, "")
  const section = md.split(/^##\s+/m).find((s) => /^projects\s*$/im.test(s.split("\n")[0]))
  if (!section) return []

  return section.split("\n").flatMap((line): Project[] => {
    if (!/^\s*[-*]\s+/.test(line)) return []
    let rest = line.replace(/^\s*[-*]\s+/, "")
    const link = rest.match(LINK)
    rest = rest.replace(LINK, "")
    const set = rest.match(/\{\s*(\d{4}-\d{2}(?:-\d{2})?)\s*\}/)?.[1]
    rest = rest.replace(/\{[^}]*\}/g, "")
    const [name, note] = link ? [link[1], rest] : rest.split(/\s+[—–-]\s+/)
    return [
      {
        name: name.trim(),
        href: link?.[2],
        note: note?.replace(/^\s*[—–-]\s*/, "").trim() || undefined,
        date: set ?? postDate(link?.[2]),
      },
    ]
  })
}
