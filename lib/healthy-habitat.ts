import { getPlaylist, type Video } from "./youtube"

// Healthy Habitat, Parker's earlier podcast (2023–24): on YouTube as a playlist and on Spotify under the
// show name "the coffee house". Shown on /audio (an "Earlier" list) and as Podcast items on /archive.
export const HEALTHY_HABITAT = {
  name: "Healthy Habitat",
  playlist: "PLH74yqZlYCjDiLGSItWfetG7WkguSH3sf",
  youtube: "https://www.youtube.com/playlist?list=PLH74yqZlYCjDiLGSItWfetG7WkguSH3sf",
  spotify: "https://open.spotify.com/show/1nQN1QxVHftXei4eT4VG4y",
}

// Episodes newest first, titles without the trailing "| Healthy Habitat #N" (number kept separately).
export type HabitatEpisode = Video & { number?: number; name: string }

export async function getHealthyHabitat(): Promise<HabitatEpisode[]> {
  const videos = await getPlaylist(HEALTHY_HABITAT.playlist)
  return videos
    .map((v) => {
      const number = Number(v.title.match(/Healthy Habitat\s*#(\d+)/i)?.[1]) || undefined
      const name = v.title.replace(/\s*\|\s*Healthy Habitat\s*#?\d*\s*$/i, "").trim() || v.title
      return { ...v, number, name }
    })
    .sort((a, b) => b.date.localeCompare(a.date))
}
