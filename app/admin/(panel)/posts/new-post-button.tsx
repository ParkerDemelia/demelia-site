"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/audio/ui"
import type { PostKind } from "@/lib/db/schema"

export function NewPostButton({ kind, children, variant }: { kind: PostKind; children: React.ReactNode; variant?: "default" | "outline" }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  async function create() {
    setBusy(true)
    const res = await fetch("/api/admin/posts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind }) })
    if (!res.ok) return setBusy(false)
    const { id } = await res.json()
    router.push(`/admin/posts/${id}`)
  }
  return (
    <Button onClick={create} disabled={busy} size="sm" variant={variant}>
      {children}
    </Button>
  )
}
