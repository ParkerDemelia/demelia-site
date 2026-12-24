import { existsSync, readFileSync } from "fs"
import { join } from "path"
import matter from "gray-matter"

// Two small content files:
//   content/currently.md     the home page's "Currently" list, one "- " line each (markdown)
//   content/writing-dump.md  the page at /journal/writing-dump
function read(file: string) {
  const path = join(process.cwd(), "content", file)
  const { data, content } = matter(existsSync(path) ? readFileSync(path, "utf-8") : "")
  return { data, body: content.replace(/%%[\s\S]*?%%/g, "").trim() }
}

export function getCurrently(): string[] {
  return read("currently.md").body.split("\n").flatMap((line) => {
    const m = line.match(/^\s*[-*]\s+(.+)$/)
    return m ? [m[1].trim()] : []
  })
}

export function getWritingDump() {
  const { data, body } = read("writing-dump.md")
  return { title: String(data.title ?? "Writing dump"), subtitle: String(data.subtitle ?? ""), body }
}
