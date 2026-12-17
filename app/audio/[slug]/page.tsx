import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { getEpisode, takeawayList } from "@/lib/audio"
import { plainText } from "@/lib/journal"
import { SITE_URL } from "@/lib/admin/posts"
import { AudioPlayer } from "@/components/audio/player"
import { Subscribe } from "@/components/audio/subscribe"

// One episode: player, summary and key takeaways, show notes, then the transcript. Same standalone look as /audio.
export const revalidate = 3600

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const ep = await getEpisode(params.slug)
  if (!ep) return {}
  const description = ep.summary || plainText(ep.notes ?? "").slice(0, 200) || takeawayList(ep.takeaways)[0] || "An episode from Parker Demelia."
  return {
    title: `${ep.title} · audio · Parker Demelia`,
    description,
    alternates: { canonical: `${SITE_URL}/audio/${ep.slug}`, types: { "application/rss+xml": "/audio/feed.xml" } },
    openGraph: { title: ep.title, description, type: "music.song", audio: ep.url },
  }
}

export default async function EpisodePage({ params }: { params: { slug: string } }) {
  const ep = await getEpisode(params.slug)
  if (!ep) notFound()
  const takeaways = takeawayList(ep.takeaways)

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-10 px-5 py-16">
      <header className="text-center">
        <Link href="/audio" className="text-sm font-semibold uppercase tracking-[0.3em]">
          audio
        </Link>
        <p className="mt-1 text-sm text-neutral-500">by Parker Demelia</p>
      </header>
      <AudioPlayer episodes={[ep]} single />
      {ep.youtubeUrl && (
        <p className="-mt-4 text-center text-sm">
          <a href={ep.youtubeUrl} target="_blank" rel="noopener noreferrer" className="text-neutral-500 underline-offset-4 hover:text-neutral-900 hover:underline">
            Watch on YouTube ↗
          </a>
        </p>
      )}
      {(ep.summary || takeaways.length > 0) && (
        <section aria-label="About this episode" className="-mt-2">
          {ep.summary && <p className="text-[16px] leading-relaxed text-neutral-800">{ep.summary}</p>}
          {takeaways.length > 0 && (
            <>
              <h2 id="takeaways" className={`${ep.summary ? "mt-6" : ""} text-xs font-semibold uppercase tracking-[0.3em]`}>
                Key takeaways
              </h2>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-neutral-800">
                {takeaways.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
      {ep.notes && (
        <section aria-labelledby="notes">
          <h2 id="notes" className="text-xs font-semibold uppercase tracking-[0.3em]">
            Show notes
          </h2>
          <div
            className="mt-3 space-y-3 text-[15px] leading-relaxed text-neutral-800 [&_a]:underline [&_a]:underline-offset-4 [&_h3]:pt-2 [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5"
            dangerouslySetInnerHTML={{ __html: ep.notes }}
          />
        </section>
      )}
      {ep.transcript && (
        <section aria-labelledby="transcript">
          <details>
            <summary id="transcript" className="cursor-pointer text-xs font-semibold uppercase tracking-[0.3em]">
              Transcript
            </summary>
            <div className="mt-3 space-y-3 text-sm leading-relaxed text-neutral-700">
              {ep.transcript.split(/\n\s*\n/).map((para, i) => {
                // "## Heading" lines (added by Send to Claude) mark a change of topic
                if (para.startsWith("## "))
                  return (
                    <h3 key={i} className="pt-3 text-sm font-semibold text-neutral-900">
                      {para.slice(3)}
                    </h3>
                  )
                const m = para.match(/^\[(\d[\d:]*)\]\s*/)
                return (
                  <p key={i}>
                    {m && <span className="mr-2 text-xs tabular-nums text-neutral-400">{m[1]}</span>}
                    {m ? para.slice(m[0].length) : para}
                  </p>
                )
              })}
            </div>
          </details>
        </section>
      )}
      <footer className="flex w-full flex-col items-center gap-3 border-t border-neutral-200 pt-10">
        <Link href="/audio" className="text-sm text-neutral-500 hover:text-neutral-900">
          ← All episodes
        </Link>
        <p className="mt-4 text-sm text-neutral-500">Get new episodes by email</p>
        <Subscribe />
      </footer>
    </main>
  )
}
