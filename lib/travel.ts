import { existsSync, readFileSync } from "fs"
import { join } from "path"
import matter from "gray-matter"
import { rewriteEmbeds } from "./vault"

// /travel: content/travel.md, a written page about how I travel. The body is markdown; a line that is just
// {expenses} marks where the expenses card goes (after the first section if the line isn't there).
const PATH = join(process.cwd(), "content", "travel.md")

export type TravelPage = { title: string; summary: string; before: string; after: string }

export function getTravelPage(): TravelPage {
  const raw = existsSync(PATH) ? readFileSync(PATH, "utf-8") : ""
  const { data, content } = matter(raw)
  const body = rewriteEmbeds(content.replace(/%%[\s\S]*?%%/g, "")).trim()
  let [before, after] = body.split(/^\{expenses\}\s*$/m)
  if (after === undefined) {
    // no marker: after the first section (the second ## heading), or at the end
    const second = [...body.matchAll(/^## /gm)][1]?.index
    ;[before, after] = second != null ? [body.slice(0, second), body.slice(second)] : [body, ""]
  }
  return {
    title: String(data.title ?? "How I travel"),
    summary: String(data.summary ?? ""),
    before: before.trim(),
    after: (after ?? "").trim(),
  }
}
