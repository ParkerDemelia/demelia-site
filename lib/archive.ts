import { PODCAST_URL } from "@/components/site/site-config"
import { getEpisodes } from "./audio"
import { getJourne } from "./journe"
import { getPosts, monthLabel } from "./posts"
import { getVideos } from "./youtube"
import { getHealthyHabitat } from "./healthy-habitat"

// Everything on /archive, newest first: Substack essays, YouTube videos (no Shorts), podcast episodes
// (the audio site plus Healthy Habitat, the earlier show) and JOURNE entries.
// Essays open on Substack and JOURNE entries aren't links: /blog and /journe still use the old theme.
export type ArchiveType = "Essay" | "Video" | "Podcast" | "JOURNE"
export type ArchiveItem = { title: string; type: ArchiveType; href?: string; date: string; dateLabel: string }


export async function getArchive(): Promise<ArchiveItem[]> {
  const [posts, videos, episodes, habitat] = await Promise.all([
    getPosts(),
    getVideos(),
    getEpisodes().catch(() => []),
    getHealthyHabitat(),
  ])
  // Healthy Habitat episodes are on the channel too: list them once, as Podcast
  const habitatIds = new Set(habitat.map((h) => h.id))
  const journe = (() => {
    try {
      return getJourne().entries.filter((e) => e.isoDate && e.title)
    } catch {
      return []
    }
  })()

  const items: Omit<ArchiveItem, "dateLabel">[] = [
    ...posts.map((p) => ({ title: p.title, type: "Essay" as const, href: p.substackUrl, date: p.date })),
    ...videos.filter((v) => !v.short && !habitatIds.has(v.id)).map((v) => ({ title: v.title, type: "Video" as const, href: v.href, date: v.date })),
    ...episodes.map((e) => ({ title: e.title, type: "Podcast" as const, href: PODCAST_URL, date: e.date.slice(0, 10) })),
    ...habitat.map((h) => ({ title: h.title, type: "Podcast" as const, href: h.href, date: h.date })),
    ...journe.map((e) => ({ title: e.title, type: "JOURNE" as const, date: e.isoDate! })),
  ]
  return items
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((i) => ({ ...i, dateLabel: monthLabel(i.date) }))
}
