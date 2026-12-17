import { PODCAST_URL } from "@/components/site/site-config"
import { getEpisodes } from "./audio"
import { getProjects } from "./projects"
import { findCaseStudy, getCaseStudies } from "./work"
import { getPosts, monthLabel } from "./posts"
import { getVideos } from "./youtube"
import { getHealthyHabitat } from "./healthy-habitat"

// Everything on /archive, newest first: Substack essays, YouTube videos (no Shorts), podcast episodes
// (the audio site plus Healthy Habitat, the earlier show) and projects (the "## Projects" list in content/work.md).
// Essays open on Substack: /blog still uses the old theme. Undated projects sort to the bottom.
export type ArchiveType = "Essay" | "Video" | "Podcast" | "Project"
export type ArchiveItem = { title: string; type: ArchiveType; href?: string; date: string; dateLabel: string }


// work.md projects plus every case study (which open on their own /work/<slug> page). A project that has a
// case study is listed once, linking to the case study.
function projects(): Omit<ArchiveItem, "dateLabel">[] {
  const studies = getCaseStudies()
  const used = new Set<string>()
  const listed = getProjects().map((p) => {
    const study = findCaseStudy({ name: p.name, link: p.href }, studies)
    if (study) used.add(study.slug)
    const href = study ? `/work/${encodeURIComponent(study.slug)}` : p.href
    return { title: p.name, type: "Project" as const, href, date: p.date || study?.date || "" }
  })
  const rest = studies
    .filter((s) => !used.has(s.slug))
    .map((s) => ({ title: s.title.replace(/^./, (c) => c.toUpperCase()), type: "Project" as const, href: `/work/${encodeURIComponent(s.slug)}`, date: s.date ?? "" }))
  return [...listed, ...rest]
}

export async function getArchive(): Promise<ArchiveItem[]> {
  const [posts, videos, episodes, habitat] = await Promise.all([
    getPosts(),
    getVideos(),
    getEpisodes().catch(() => []),
    getHealthyHabitat(),
  ])
  // Healthy Habitat episodes are on the channel too: list them once, as Podcast
  const habitatIds = new Set(habitat.map((h) => h.id))

  const items: Omit<ArchiveItem, "dateLabel">[] = [
    ...posts.map((p) => ({ title: p.title, type: "Essay" as const, href: p.substackUrl, date: p.date })),
    ...videos.filter((v) => !v.short && !habitatIds.has(v.id)).map((v) => ({ title: v.title, type: "Video" as const, href: v.href, date: v.date })),
    ...episodes.map((e) => ({ title: e.title, type: "Podcast" as const, href: PODCAST_URL, date: e.date.slice(0, 10) })),
    ...habitat.map((h) => ({ title: h.title, type: "Podcast" as const, href: h.href, date: h.date })),
    ...projects(),
  ]
  return items
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((i) => ({ ...i, dateLabel: monthLabel(i.date) }))
}
