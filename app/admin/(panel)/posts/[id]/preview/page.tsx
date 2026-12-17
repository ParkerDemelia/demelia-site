import { notFound } from "next/navigation"
import { eq } from "drizzle-orm"
import { db, posts } from "@/lib/db"
import { ReadingArticle } from "@/components/reading/article"

export const dynamic = "force-dynamic"

// How the post will read on the site. The public /journal and /shelf pages (phase 4) use the same component.
export default async function PreviewPage({ params }: { params: { id: string } }) {
  const [post] = await db().select().from(posts).where(eq(posts.id, Number(params.id)))
  if (!post) notFound()
  return (
    <div className="-my-8 py-10">
      <p className="mb-8 text-center text-xs uppercase tracking-[0.3em] text-neutral-400">Preview · {post.status}</p>
      <ReadingArticle title={post.title} subtitle={post.subtitle} bodyHtml={post.bodyHtml} date={post.publishedAt} />
    </div>
  )
}
