import { handleUploadPresigned, type HandleUploadPresignedBody } from "@vercel/blob/client"
import { issueSignedToken } from "@vercel/blob"
import { NextResponse } from "next/server"

// Images for posts go straight from the browser to Vercel Blob under images/ (same signing as
// /api/admin/episodes/upload). Middleware has already checked the admin session. No upload-finished callback:
// Blob would call it without the session cookie, and the editor inserts the image itself.
const MAX = 25 * 1024 ** 2

export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadPresignedBody
  try {
    const json = await handleUploadPresigned({
      body,
      request,
      getSignedToken: async (pathname) => {
        if (!/^images\/[\w.-]+$/.test(pathname)) throw new Error("Bad path")
        const token = await issueSignedToken({
          pathname,
          operations: ["put"],
          validUntil: Date.now() + 10 * 60 * 1000,
          allowedContentTypes: ["image/*"],
          maximumSizeInBytes: MAX,
        })
        return { token, urlOptions: { addRandomSuffix: true } }
      },
    })
    return NextResponse.json(json)
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 })
  }
}
