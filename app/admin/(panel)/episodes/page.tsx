import Link from "next/link"
import { desc } from "drizzle-orm"
import { db, episodes } from "@/lib/db"
import { syncEpisodes } from "@/lib/audio"
import { cn } from "@/lib/utils"
import { UploadEpisode } from "./upload"

export const dynamic = "force-dynamic"

const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
const mb = (n: number) => (n ? `${Math.round(n / 1024 / 1024)} MB` : "")

export default async function EpisodesPage() {
  // pick up audio files that are in Blob but not in the table yet (older uploads, files added by hand)
  const added = await syncEpisodes().catch((e) => {
    console.error("Episode sync failed:", e)
    return 0
  })
  const rows = await db()
    .select({ id: episodes.id, title: episodes.title, date: episodes.date, size: episodes.size, hidden: episodes.hidden, notes: episodes.notes, takeaways: episodes.takeaways, transcript: episodes.transcript })
    .from(episodes)
    .orderBy(desc(episodes.date))

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-lg font-semibold">Episodes</h1>
        <p className="mt-1 max-w-xl text-sm text-neutral-500">
          Upload an episode, then add show notes, key takeaways and a transcript. They show on /audio, each episode&apos;s page and in podcast apps.
          {added > 0 && ` Found ${added} episode${added === 1 ? "" : "s"} already in storage and added ${added === 1 ? "it" : "them"} here.`}
        </p>
      </div>
      <UploadEpisode />
      {rows.length === 0 ? (
        <p className="text-sm text-neutral-500">No episodes yet.</p>
      ) : (
        <ul className="divide-y divide-neutral-100 border-y border-neutral-200">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/admin/episodes/${r.id}`} className="flex items-baseline gap-4 py-3 hover:bg-neutral-50">
                <span className={cn("min-w-0 flex-1 truncate font-medium", r.hidden && "text-neutral-400")}>{r.title}</span>
                <span className="hidden gap-2 text-xs text-neutral-400 sm:flex">
                  {r.hidden && <span className="rounded bg-neutral-100 px-1.5 text-neutral-600">Hidden</span>}
                  {!r.notes && <span>no notes</span>}
                  {!r.takeaways && <span>no takeaways</span>}
                  {r.transcript && <span className="text-emerald-700">transcript</span>}
                </span>
                <span className="w-16 flex-none text-right text-xs text-neutral-400">{mb(r.size)}</span>
                <span className="w-28 flex-none text-right text-xs tabular-nums text-neutral-500">{fmt(r.date)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
