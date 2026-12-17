"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { uploadPresigned } from "@vercel/blob/client"
import { Button, Input } from "@/components/audio/ui"

const b64url = (s: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")

// Uploads straight from the browser to Blob (episodes/<date>_<time>__<title>.<ext>), then creates the
// episode and opens it for notes, takeaways and a transcript.
export function UploadEpisode() {
  const router = useRouter()
  const [progress, setProgress] = useState<number | null>(null)
  const [msg, setMsg] = useState("")

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const file = form.get("file") as File
    if (!file?.size) return
    const title = ((form.get("title") as string) || "").trim() || file.name.replace(/\.[^.]+$/, "")
    const ext = file.name.split(".").pop()?.toLowerCase() || "mp3"
    const date = (form.get("date") as string) || new Date().toISOString().slice(0, 10)
    setMsg("")
    setProgress(0)
    try {
      const blob = await uploadPresigned(`episodes/${date}_${Date.now()}__${b64url(title)}.${ext}`, file, {
        access: "public",
        handleUploadUrl: "/api/admin/episodes/upload",
        multipart: true,
        onUploadProgress: ({ percentage }) => setProgress(Math.round(percentage)),
      })
      const res = await fetch("/api/admin/episodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blobPath: blob.pathname, url: blob.url, size: file.size, title, date }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error ?? `Error ${res.status}`)
      router.push(`/admin/episodes/${data.id}`)
    } catch (err) {
      setMsg(`Upload failed: ${(err as Error).message}`)
      setProgress(null)
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-3 rounded-lg border border-neutral-200 p-4 sm:grid-cols-[1fr_160px]">
      <Input name="title" placeholder="Episode title (defaults to the file name)" />
      <Input name="date" type="date" aria-label="Episode date" defaultValue={new Date().toISOString().slice(0, 10)} />
      <Input name="file" type="file" accept="audio/*" required className="sm:col-span-1" />
      <Button type="submit" disabled={progress !== null}>
        {progress !== null ? `Uploading ${progress}%` : "Upload episode"}
      </Button>
      {msg && <p className="text-sm text-red-600 sm:col-span-2">{msg}</p>}
    </form>
  )
}
