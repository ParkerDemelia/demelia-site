import { notFound } from "next/navigation"
import { eq } from "drizzle-orm"
import { db, posts } from "@/lib/db"
import { PostEditor } from "./editor"

export const dynamic = "force-dynamic"

export default async function EditPostPage({ params }: { params: { id: string } }) {
  const [post] = await db().select().from(posts).where(eq(posts.id, Number(params.id)))
  if (!post) notFound()
  const { updatedAt, createdAt, parentId, cover, ...rest } = post
  return <PostEditor post={{ ...rest, publishedAt: post.publishedAt?.toISOString() ?? null }} />
}
