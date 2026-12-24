import { existsSync, readFileSync } from "fs"
import { join } from "path"
import matter from "gray-matter"
import { rewriteEmbeds } from "./vault"

// /travel's heading, summary and optional writing: content/travel.md. Everything else on the page comes from
// backpacking.md, journe.md, gear.md and the Notion expenses.
const PATH = join(process.cwd(), "content", "travel.md")

export type TravelPage = { title: string; summary: string; body: string }

export function getTravelPage(): TravelPage {
  const { data, content } = matter(existsSync(PATH) ? readFileSync(PATH, "utf-8") : "")
  return {
    title: String(data.title ?? "Travel"),
    summary: String(data.summary ?? ""),
    body: rewriteEmbeds(content.replace(/%%[\s\S]*?%%/g, "")).trim(),
  }
}
