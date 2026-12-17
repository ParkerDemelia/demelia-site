import { handleUploadPresigned, type HandleUploadPresignedBody } from "@vercel/blob/client"
import { issueSignedToken } from "@vercel/blob"
import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

// /audio/upload sends the file straight from the browser to Vercel Blob (episodes are too big to pass
// through a serverless function). This route checks the password (UPLOAD_PASSWORD), then hands the
// browser a short-lived presigned URL scoped to that one episodes/ path. It signs with the store
// connection Vercel set up (BLOB_STORE_ID + the deployment's OIDC token), so no read-write token is
// needed; BLOB_WEBHOOK_PUBLIC_KEY verifies Blob's "upload finished" callback.
const MAX = 2 * 1024 ** 3

export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadPresignedBody
  try {
    const json = await handleUploadPresigned({
      body,
      request,
      getSignedToken: async (pathname, clientPayload) => {
        if (!process.env.UPLOAD_PASSWORD || clientPayload !== process.env.UPLOAD_PASSWORD) throw new Error("Wrong password")
        if (!/^episodes\/[^/]+$/.test(pathname)) throw new Error("Bad path")
        const token = await issueSignedToken({
          pathname,
          operations: ["put"],
          validUntil: Date.now() + 60 * 60 * 1000,
          allowedContentTypes: ["audio/*"],
          maximumSizeInBytes: MAX,
        })
        // the password must not ride along to the upload-completed callback
        return { token, urlOptions: { addRandomSuffix: false, tokenPayload: "" } }
      },
      onUploadCompleted: async () => {
        revalidatePath("/audio")
        revalidatePath("/audio/feed.xml")
        revalidatePath("/")
      },
    })
    return NextResponse.json(json)
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 })
  }
}
