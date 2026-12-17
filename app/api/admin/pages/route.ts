import { NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import { isPagePath, viaGitHub, writePage } from "@/lib/admin/pages"

// Save a page file: { path, text, sha }. Live: a commit to main (Vercel redeploys). Locally: the file on disk.
export async function POST(request: Request) {
  const { path, text, sha } = await request.json().catch(() => ({}))
  if (typeof path !== "string" || !isPagePath(path)) return NextResponse.json({ error: "Not a page file" }, { status: 400 })
  if (typeof text !== "string" || text.length > 500_000) return NextResponse.json({ error: "Nothing to save" }, { status: 400 })
  try {
    const out = await writePage(path, text.replace(/\r\n/g, "\n"), typeof sha === "string" ? sha : "")
    if (!viaGitHub()) revalidatePath("/", "layout")
    return NextResponse.json({ ok: true, ...out, live: viaGitHub() })
  } catch (e) {
    const status = (e as { status?: number }).status
    if (status === 409 || status === 422)
      return NextResponse.json({ error: "This file changed somewhere else (Obsidian or another tab) since you opened it. Copy your edits, reload, and apply them again." }, { status: 409 })
    return NextResponse.json({ error: (e as Error).message }, { status: status && status < 500 ? 400 : 502 })
  }
}
