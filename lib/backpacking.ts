import { existsSync, readFileSync } from "fs"
import { join } from "path"
import matter from "gray-matter"
import { resolveMedia } from "./vault"

// /travel's Backpacking section (its first photo is the home page's Travel card): frontmatter in content/backpacking.md.
const PATH = join(process.cwd(), "content", "backpacking.md")

export type Backpacking = {
  title: string
  summary?: string
  countries: string[]
  photos: { src?: string; place: string }[]
  posts: { title: string; href: string; kind: string }[]
  trips: Trip[]
}

export type Trip = { label: string; when: string; start: string; end: string }

const iso = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? ""))

export function getBackpacking(): Backpacking | null {
  if (!existsSync(PATH)) return null
  const { data } = matter(readFileSync(PATH, "utf-8"))
  const list = <T,>(v: unknown) => (Array.isArray(v) ? (v as T[]) : [])
  return {
    title: String(data.title ?? "Backpacking"),
    summary: data.summary ? String(data.summary) : undefined,
    countries: list<string>(data.countries).map(String),
    photos: list<{ src?: string; place?: string }>(data.photos).map((p) => ({
      src: p.src ? (resolveMedia(String(p.src)) ?? undefined) : undefined,
      place: String(p.place ?? ""),
    })),
    posts: list<{ title?: string; href?: string; kind?: string }>(data.posts)
      .filter((p) => p.title && p.href)
      .map((p) => ({ title: String(p.title), href: String(p.href), kind: String(p.kind ?? "Post") })),
    trips: list<Record<string, unknown>>(data.trips)
      .map((t) => ({ label: String(t.label ?? ""), when: String(t.when ?? ""), start: iso(t.start), end: iso(t.end) }))
      .filter((t) => t.label && t.start && t.end),
  }
}
