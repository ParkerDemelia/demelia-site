import { handleUploadPresigned, type HandleUploadPresignedBody } from "@vercel/blob/client"
import { issueSignedToken } from "@vercel/blob"
import { NextResponse } from "next/server"

// Episode audio goes straight from the browser to Vercel Blob under episodes/ (files are too big to pass
// through a serverless function). Middleware has already checked the admin session. No upload-finished
// callback: the admin page creates the episode row itself once the upload returns.
const MAX = 2 * 1024 ** 3

export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadPresignedBody
  try {
    const json = await handleUploadPresigned({
      body,
      request,
      getSignedToken: async (pathname) => {
        if (!/^episodes\/[^/]+$/.test(pathname)) throw new Error("Bad path")
        const token = await issueSignedToken({
          pathname,
          operations: ["put"],
          validUntil: Date.now() + 60 * 60 * 1000,
          allowedContentTypes: ["audio/*"],
          maximumSizeInBytes: MAX,
        })
        return { token, urlOptions: { addRandomSuffix: false } }
      },
    })
    return NextResponse.json(json)
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 })
  }
}
