import { notFound, permanentRedirect } from "next/navigation"
import { findAnyKind, getPublicPost, postHref } from "@/lib/journal"
import { PostPage, postMetadata, postNeighbours } from "@/components/reading/post-page"

// Posts are written in /admin; saving there refreshes this page (revalidatePath in the admin routes).
export const revalidate = 3600

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const post = await getPublicPost("journal", decodeURIComponent(params.slug))
  return post ? postMetadata(post) : {}
}

export default async function JournalEntry({ params }: { params: { slug: string } }) {
  const slug = decodeURIComponent(params.slug)
  const post = await getPublicPost("journal", slug)
  if (!post) {
    // old /blog/<slug> links land here; a story on the shelf lives at /shelf/<slug>
    const other = await findAnyKind(slug)
    if (other) permanentRedirect(postHref(other))
    notFound()
  }
  return <PostPage post={post} back={{ href: "/journal", label: "All journal entries" }} {...await postNeighbours(post)} />
}
