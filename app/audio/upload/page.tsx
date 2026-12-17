"use client"

import { useState } from "react"
import { uploadPresigned } from "@vercel/blob/client"
import { Button, Card, Input } from "@/components/audio/ui"

const b64url = (s: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")

// Not linked from anywhere — bookmark it. The password is checked server-side against UPLOAD_PASSWORD.
export default function AudioUploadPage() {
  const [progress, setProgress] = useState<number | null>(null)
  const [msg, setMsg] = useState("")

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formEl = e.currentTarget
    const form = new FormData(formEl)
    const file = form.get("file") as File
    const title = ((form.get("title") as string) || "").trim() || file.name.replace(/\.[^.]+$/, "")
    const ext = file.name.split(".").pop()?.toLowerCase() || "mp3"
    const date = (form.get("date") as string) || new Date().toISOString().slice(0, 10)
    setMsg("")
    setProgress(0)
    try {
      await uploadPresigned(`episodes/${date}_${Date.now()}__${b64url(title)}.${ext}`, file, {
        access: "public",
        handleUploadUrl: "/api/audio/upload",
        clientPayload: form.get("password") as string,
        multipart: true,
        onUploadProgress: ({ percentage }) => setProgress(Math.round(percentage)),
      })
      setMsg("Uploaded. It'll show on /audio within a minute.")
      formEl.reset()
    } catch (err) {
      // the library only says "Failed to retrieve the presigned URL"; ask the route for its actual reason
      let reason = (err as Error).message
      try {
        const res = await fetch("/api/audio/upload", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ type: "blob.generate-presigned-url", payload: { pathname: "episodes/check.mp3", clientPayload: form.get("password"), multipart: false } }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok && data.error) reason = data.error
      } catch {}
      setMsg(reason)
    } finally {
      setProgress(null)
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5">
      <Card className="p-6">
        <h1 className="text-lg font-semibold">Upload episode</h1>
        <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-3">
          <Input name="title" placeholder="Episode title (defaults to filename)" />
          <label className="flex flex-col gap-1 text-xs text-neutral-500">
            Episode date
            <Input name="date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} />
          </label>
          <Input name="file" type="file" accept="audio/*" required />
          <Input name="password" type="password" placeholder="Password" required />
          <Button type="submit" disabled={progress !== null}>
            {progress !== null ? `Uploading ${progress}%` : "Upload"}
          </Button>
          {msg && <p className="text-sm text-neutral-600">{msg}</p>}
        </form>
      </Card>
    </main>
  )
}
