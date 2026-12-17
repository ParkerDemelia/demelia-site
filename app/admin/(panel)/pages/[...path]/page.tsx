import { notFound } from "next/navigation"
import { pageUrl, readPage, viaGitHub } from "@/lib/admin/pages"
import { PageEditor } from "./editor"

export const dynamic = "force-dynamic"

export default async function EditPage({ params }: { params: { path: string[] } }) {
  const path = `content/${params.path.map(decodeURIComponent).join("/")}`
  let file: Awaited<ReturnType<typeof readPage>>
  try {
    file = await readPage(path)
  } catch (e) {
    return <p className="max-w-xl text-sm text-red-600">{(e as Error).message}</p>
  }
  if (!file) notFound()
  return <PageEditor path={path} text={file.text} sha={file.sha} url={pageUrl(path)} live={viaGitHub()} />
}
