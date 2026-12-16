import { existsSync, readdirSync, readFileSync } from "fs"
import { join } from "path"
import matter from "gray-matter"
import { resolveMedia } from "./vault"

// Client projects for /work and the home page's Freelance section: one file per client in
// content/clients/<name>.md (see content/clients/_README.md). Files starting with "_" are ignored.
const DIR = join(process.cwd(), "content", "clients")

export type Client = {
  slug: string
  name: string
  location?: string
  kind?: string
  url?: string
  tags: string[]
  image?: string
  summary: string
  order: number
}

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined)

export function getClients(): Client[] {
  if (!existsSync(DIR)) return []
  return readdirSync(DIR)
    .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
    .flatMap((file): Client[] => {
      const { data, content } = matter(readFileSync(join(DIR, file), "utf-8"))
      if (data.draft === true) return []
      const image = str(data.image)
      return [
        {
          slug: file.replace(/\.md$/, ""),
          name: str(data.name) ?? file.replace(/\.md$/, ""),
          location: str(data.location),
          kind: str(data.kind),
          url: str(data.url),
          tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
          image: image ? (resolveMedia(image) ?? undefined) : undefined,
          summary: content.trim(),
          order: Number(data.order ?? 99),
        },
      ]
    })
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name))
}
