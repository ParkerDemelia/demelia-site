import type { Metadata } from "next"
import { getEpisodes } from "@/lib/audio"
import { HEALTHY_HABITAT, getHealthyHabitat } from "@/lib/healthy-habitat"
import { AudioPlayer } from "@/components/audio/player"
import { Subscribe } from "@/components/audio/subscribe"

export const metadata: Metadata = {
  title: "audio · Parker Demelia",
  description: "Recordings from Parker Demelia.",
  alternates: { types: { "application/rss+xml": "/audio/feed.xml" } },
}

// Standalone page with its own look (see app/audio/layout.tsx). Episodes come from the episodes table (lib/audio.ts);
// upload and edit them in /admin/episodes.
export const revalidate = 60

export default async function AudioPage() {
  const [episodes, habitat] = await Promise.all([getEpisodes(), getHealthyHabitat()])
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center gap-12 px-5 py-16">
      <header className="text-center">
        <h1 className="text-sm font-semibold uppercase tracking-[0.3em]">audio</h1>
        <p className="mt-1 text-sm text-neutral-500">by Parker Demelia</p>
      </header>
      <AudioPlayer episodes={episodes} />
      {habitat.length > 0 && (
        // The earlier show, 2023–24. Episodes open on YouTube; it's also on Spotify.
        <section aria-labelledby="earlier" className="w-full">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="earlier" className="text-xs font-semibold uppercase tracking-[0.3em]">
              Earlier · {HEALTHY_HABITAT.name}
            </h2>
            <p className="flex gap-3 text-xs text-neutral-500">
              <a href={HEALTHY_HABITAT.spotify} target="_blank" rel="noopener noreferrer" className="hover:text-neutral-900">
                Spotify
              </a>
              <a href={HEALTHY_HABITAT.youtube} target="_blank" rel="noopener noreferrer" className="hover:text-neutral-900">
                YouTube
              </a>
            </p>
          </div>
          <ol className="mt-3 border-t border-neutral-200">
            {habitat.map((h) => (
              <li key={h.id}>
                <a
                  href={h.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-baseline gap-3 border-b border-neutral-100 py-2.5 text-sm hover:text-neutral-500"
                >
                  {h.number && <span className="w-6 flex-none text-xs tabular-nums text-neutral-400">#{h.number}</span>}
                  <span className="min-w-0 flex-1">{h.name}</span>
                  <span className="flex-none text-xs tabular-nums text-neutral-400">{h.date.slice(0, 4)}</span>
                </a>
              </li>
            ))}
          </ol>
        </section>
      )}
      <footer className="flex w-full flex-col items-center gap-3 border-t border-neutral-200 pt-10">
        <p className="text-sm text-neutral-500">Get new episodes by email</p>
        <Subscribe />
        <a href="/audio/feed.xml" className="text-xs text-neutral-400 underline-offset-4 hover:underline">
          RSS
        </a>
      </footer>
    </main>
  )
}
