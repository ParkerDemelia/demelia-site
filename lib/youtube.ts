// Latest uploads from the YouTube channel's public RSS feed (the 15 newest). No API key needed.
// YOUTUBE_CHANNEL_ID overrides the channel (default: @parker.demelia).
const CHANNEL_ID = process.env.YOUTUBE_CHANNEL_ID ?? "UC32nEra4j36FonCMA1Fhk4w"

// short: a YouTube Short. The feed links those to /shorts/<id> instead of /watch?v=<id>.
export type Video = { id: string; title: string; href: string; date: string; thumbnail: string; short: boolean }

const decode = (s: string) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")

export function getVideos(): Promise<Video[]> {
  return fromFeed(`https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`)
}

// A playlist's public feed (its 15 newest videos), e.g. Healthy Habitat in lib/healthy-habitat.ts.
export function getPlaylist(id: string): Promise<Video[]> {
  return fromFeed(`https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(id)}`)
}

async function fromFeed(url: string): Promise<Video[]> {
  try {
    const res = await fetch(url, { next: { revalidate: 3600 } })
    if (!res.ok) return []
    const xml = await res.text()
    return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].flatMap(([, e]): Video[] => {
      const id = e.match(/<yt:videoId>([^<]+)</)?.[1]
      const title = e.match(/<title>([^<]*)</)?.[1]
      const published = e.match(/<published>([^<]+)</)?.[1]
      if (!id || !title) return []
      return [
        {
          id,
          title: decode(title),
          href: `https://www.youtube.com/watch?v=${id}`,
          date: published?.slice(0, 10) ?? "",
          thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
          short: /<link rel="alternate" href="[^"]*\/shorts\//.test(e),
        },
      ]
    })
  } catch {
    return []
  }
}
