import { existsSync, readFileSync } from "fs"
import { join } from "path"
import matter from "gray-matter"
import { resolveMedia } from "./vault"

// The home page's Backpacking section: frontmatter in content/backpacking.md.
const PATH = join(process.cwd(), "content", "backpacking.md")

export type Backpacking = {
  title: string
  countries: string[]
  when?: string
  months?: string
  photos: { src?: string; place: string }[]
  posts: { title: string; href: string; kind: string }[]
}

export function getBackpacking(): Backpacking | null {
  if (!existsSync(PATH)) return null
  const { data } = matter(readFileSync(PATH, "utf-8"))
  const list = <T,>(v: unknown) => (Array.isArray(v) ? (v as T[]) : [])
  return {
    title: String(data.title ?? "Backpacking"),
    countries: list<string>(data.countries).map(String),
    when: data.when ? String(data.when) : undefined,
    months: data.months != null ? String(data.months) : undefined,
    photos: list<{ src?: string; place?: string }>(data.photos).map((p) => ({
      src: p.src ? (resolveMedia(String(p.src)) ?? undefined) : undefined,
      place: String(p.place ?? ""),
    })),
    posts: list<{ title?: string; href?: string; kind?: string }>(data.posts)
      .filter((p) => p.title && p.href)
      .map((p) => ({ title: String(p.title), href: String(p.href), kind: String(p.kind ?? "Post") })),
  }
}
