import { notFound } from "next/navigation"
import { eq } from "drizzle-orm"
import { db, episodes } from "@/lib/db"
import { SITE_URL } from "@/lib/admin/posts"
import { EpisodeEditor } from "./editor"

export const dynamic = "force-dynamic"

export default async function EpisodePage({ params }: { params: { id: string } }) {
  const id = Number(params.id)
  if (!Number.isInteger(id)) notFound()
  const [ep] = await db().select().from(episodes).where(eq(episodes.id, id))
  if (!ep) notFound()
  return (
    <EpisodeEditor
      site={SITE_URL}
      episode={{
        id: ep.id,
        title: ep.title,
        slug: ep.slug,
        date: ep.date.toISOString().slice(0, 10),
        url: ep.url,
        notes: ep.notes ?? "",
        takeaways: ep.takeaways ?? "",
        summary: ep.summary ?? "",
        youtubeUrl: ep.youtubeUrl ?? "",
        transcript: ep.transcript ?? "",
        hidden: ep.hidden,
      }}
    />
  )
}
