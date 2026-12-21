import type { Metadata } from "next"
import Link from "next/link"
import { getEpisodes } from "@/lib/audio"
import { getHits } from "@/lib/hits"
import { getVideos } from "@/lib/youtube"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { PageHeader } from "@/components/site/page-header"
import { PodcastPlayer } from "@/components/site/podcast-player"
import { SectionTitle } from "@/components/site/section-title"
import { VideoCard } from "@/components/site/video-carousel"
import { PODCAST_URL, YOUTUBE_URL } from "@/components/site/site-config"

export const metadata: Metadata = {
  title: "Media — Parker Demelia",
  description: "The podcast and videos by Parker Demelia.",
}

// Episodes come from the episodes table, uploads from the YouTube feed: refresh hourly.
export const revalidate = 3600

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })

const grid = "mt-5 grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3"

// The podcast and the videos in one place. /audio stays as the podcast's own page (player, subscribe, RSS);
// favorites come from content/hits.md, the rest is the channel's newest uploads (Shorts left out).
export default async function MediaPage() {
  const [episodes, uploads] = await Promise.all([getEpisodes().catch(() => []), getVideos()])
  const [latest, ...older] = episodes
  const hits = getHits().hits
  const favorites = new Set(hits.map((h) => h.id))
  const recent = uploads.filter((v) => !v.short && !favorites.has(v.id))

  return (
    <div className="site min-h-screen font-sans text-sm leading-[1.55]">
      <Header active="Media" />

      <main className="mx-auto max-w-[1120px] px-4 pb-16 pt-6 sm:px-10">
        <PageHeader label="Media" title="Podcast and videos">
          A podcast recorded on the road, and videos from the channel.
        </PageHeader>

        <section aria-labelledby="podcast" className="mt-12 border-t border-line pt-8">
          <div className="flex items-baseline justify-between gap-4">
            <SectionTitle id="podcast">Podcast</SectionTitle>
            <Link href={PODCAST_URL} className="text-[13px] text-quiet hover:text-ink">
              Subscribe →
            </Link>
          </div>
          <div className="max-w-[760px]">
            {latest ? (
              <PodcastPlayer title={latest.title} date={shortDate(latest.date)} src={latest.url} href={latest.slug ? `/audio/${latest.slug}` : undefined} />
            ) : (
              <p className="mt-5 text-quiet">New episodes soon.</p>
            )}
            {older.length > 0 && (
              <ul className="mt-3 list-none p-0">
                {older.map((e) => (
                  <li key={e.id}>
                    <Link
                      href={e.slug ? `/audio/${e.slug}` : PODCAST_URL}
                      className="flex justify-between gap-4 border-b border-hairline py-2.5 hover:text-subtle"
                    >
                      <span>{e.title}</span>
                      <span className="flex-none text-quiet">{shortDate(e.date)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {hits.length > 0 && (
          <section aria-labelledby="favorites" className="mt-12 border-t border-line pt-8">
            <SectionTitle id="favorites">Favorite videos</SectionTitle>
            <div className={grid}>
              {hits.map((v) => (
                <VideoCard
                  key={v.id}
                  href={v.href}
                  thumbnail={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`}
                  title={v.title}
                  meta={[v.note, v.year].filter(Boolean).join(" · ")}
                />
              ))}
            </div>
          </section>
        )}

        {recent.length > 0 && (
          <section aria-labelledby="latest" className="mt-12 border-t border-line pt-8">
            <div className="flex items-baseline justify-between gap-4">
              <SectionTitle id="latest">Latest uploads</SectionTitle>
              <a href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer" className="text-[13px] text-quiet hover:text-ink">
                YouTube →
              </a>
            </div>
            <div className={grid}>
              {recent.map((v) => (
                <VideoCard key={v.id} href={v.href} thumbnail={v.thumbnail} title={v.title} meta={shortDate(v.date)} />
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  )
}
