import { notFound, permanentRedirect } from "next/navigation"
import { findAnyKind, getPublicPost, postHref } from "@/lib/journal"
import { PostPage, postMetadata, postNeighbours } from "@/components/reading/post-page"

export const revalidate = 3600

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const post = await getPublicPost("fiction", decodeURIComponent(params.slug))
  return post ? postMetadata(post) : {}
}

export default async function ShelfStory({ params }: { params: { slug: string } }) {
  const slug = decodeURIComponent(params.slug)
  const post = await getPublicPost("fiction", slug)
  if (!post) {
    const other = await findAnyKind(slug)
    if (other) permanentRedirect(postHref(other))
    notFound()
  }
  return <PostPage post={post} back={{ href: "/journal#shelf", label: "Back to the shelf" }} {...await postNeighbours(post)} />
}
