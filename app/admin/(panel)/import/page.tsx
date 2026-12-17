import { desc, isNotNull } from "drizzle-orm"
import { db, posts } from "@/lib/db"
import { ImportReview } from "./review"

export const dynamic = "force-dynamic"

// Bring the Substack posts in, check the sort, publish. See lib/admin/substack-import.ts.
export default async function ImportPage() {
  const rows = await db()
    .select({
      id: posts.id,
      kind: posts.kind,
      title: posts.title,
      status: posts.status,
      publishedAt: posts.publishedAt,
      series: posts.series,
      labels: posts.labels,
      cover: posts.cover,
      substackUrl: posts.substackUrl,
    })
    .from(posts)
    .where(isNotNull(posts.substackUrl))
    .orderBy(desc(posts.publishedAt))

  return <ImportReview rows={rows.map((r) => ({ ...r, publishedAt: r.publishedAt?.toISOString() ?? null }))} />
}
