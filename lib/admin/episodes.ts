import { revalidatePath } from "next/cache"
import sanitizeHtml from "sanitize-html"

// Pages that show episodes: /audio, each episode page, the podcast feed, the home page player, the archive
export function refreshEpisodes() {
  revalidatePath("/", "layout")
}

// Show notes: a few paragraphs, lists and links
export const cleanNotes = (html: string) =>
  sanitizeHtml(html, {
    allowedTags: ["p", "br", "h3", "ul", "ol", "li", "a", "em", "strong", "b", "i", "blockquote"],
    allowedAttributes: { a: ["href"] },
    allowedSchemes: ["https", "http", "mailto"],
    transformTags: { h2: "h3", h1: "h3" },
  }).replace(/(<p>\s*<\/p>\s*)+$/, "")

export const isHttpUrl = (s: string) => /^https?:\/\/\S+$/.test(s)
