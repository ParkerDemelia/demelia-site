"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import type { Editor } from "@tiptap/react"
import { Button, Input } from "@/components/audio/ui"
import { RichTextEditor, SAVE_LABEL, useAutosave } from "@/components/admin/rich-text"
import { cn } from "@/lib/utils"
import type { PostKind, PostStatus, Spine } from "@/lib/db/schema"

type Post = {
  id: number
  kind: PostKind
  slug: string
  title: string
  subtitle: string | null
  bodyHtml: string
  status: PostStatus
  publishedAt: string | null
  series: string | null
  labels: string[]
  spine: Spine | null
  substackUrl: string | null
}

const SITE = "https://www.parkerdemelia.com"
const STATUSES: { value: PostStatus; label: string; hint: string }[] = [
  { value: "draft", label: "Draft", hint: "Only here in the admin." },
  { value: "scheduled", label: "Scheduled", hint: "Goes live on the date below." },
  { value: "published", label: "Published", hint: "On the site, in lists and feeds." },
  { value: "unlisted", label: "Unlisted", hint: "Anyone with the link; left out of lists." },
  { value: "private", label: "Private", hint: "Only you, signed in." },
]
const path = (kind: PostKind, slug: string) => `/${kind === "fiction" ? "shelf" : "journal"}/${slug}`

export function PostEditor({ post: initial }: { post: Post }) {
  const router = useRouter()
  const [post, setPost] = useState(initial)
  const [note, setNote] = useState("")
  const [labelsText, setLabelsText] = useState(initial.labels.join(", "))
  // the server owns slug and date (it can change them); keep what's being typed
  const { save, queue, flush, discard } = useAutosave<Post>(`/api/admin/posts/${initial.id}`, (row) =>
    setPost((p) => ({ ...p, slug: row.slug, publishedAt: row.publishedAt, status: row.status })),
  )

  const update = (fields: Partial<Post>, now = false) => {
    setPost((p) => ({ ...p, ...fields }))
    queue(fields, now)
  }

  const editorRef = useRef<Editor | null>(null)

  async function copyForSubstack() {
    const url = `${SITE}${path(post.kind, post.slug)}`
    const html = `${editorRef.current?.getHTML() ?? post.bodyHtml}<hr><p><em>Originally published at <a href="${url}">parkerdemelia.com</a>.</em></p>`
    const text = `${editorRef.current?.getText() ?? ""}\n\nOriginally published at ${url}`
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([text], { type: "text/plain" }) }),
      ])
      setNote("Copied. Paste it into a new Substack post, and choose “publish without sending email”.")
    } catch {
      setNote("Couldn't copy. The browser blocked the clipboard.")
    }
  }

  async function remove() {
    if (!window.confirm(`Delete “${post.title || "Untitled"}”? This can't be undone.`)) return
    discard()
    await fetch(`/api/admin/posts/${initial.id}`, { method: "DELETE" })
    router.push("/admin/posts")
    router.refresh()
  }

  const date = post.publishedAt ? post.publishedAt.slice(0, 10) : ""
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_260px]">
      <div className="min-w-0">
        <div className="mb-4 flex items-center justify-between text-sm text-neutral-500">
          <Link href="/admin/posts" className="hover:text-neutral-950">
            ← Posts
          </Link>
          <span className={cn(save === "error" && "text-red-600")} aria-live="polite">
            {SAVE_LABEL[save]}
          </span>
        </div>

        <div className="reading mx-auto max-w-[680px]">
          <textarea
            value={post.title}
            onChange={(e) => update({ title: e.target.value.replace(/\n/g, " ") })}
            placeholder="Title"
            rows={1}
            className="reading-title w-full resize-none overflow-hidden bg-transparent placeholder:text-neutral-300 focus:outline-none [field-sizing:content]"
          />
          <input
            value={post.subtitle ?? ""}
            onChange={(e) => update({ subtitle: e.target.value })}
            placeholder="Subtitle (optional)"
            className="reading-subtitle w-full bg-transparent placeholder:text-neutral-300 focus:outline-none"
          />

          <RichTextEditor initialHtml={initial.bodyHtml} onChange={(bodyHtml) => queue({ bodyHtml })} onNote={setNote} editorRef={editorRef} />
        </div>
      </div>

      <aside className="space-y-5 text-sm lg:sticky lg:top-6 lg:self-start">
        {note && <p className="rounded-md bg-neutral-100 p-3 text-neutral-700">{note}</p>}

        <Field label="Status">
          <select
            value={post.status}
            onChange={(e) => update({ status: e.target.value as PostStatus }, true)}
            className="h-9 w-full rounded-md border border-neutral-200 bg-white px-2"
          >
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-neutral-500">{STATUSES.find((s) => s.value === post.status)?.hint}</p>
        </Field>

        <Field label="Date">
          <Input
            type="date"
            value={date}
            onChange={(e) => update({ publishedAt: e.target.value ? `${e.target.value}T12:00:00.000Z` : null }, true)}
          />
          <p className="mt-1 text-xs text-neutral-500">The date shown on the post. Set when it first goes public if left empty.</p>
        </Field>

        <Field label="Kind">
          <select
            value={post.kind}
            onChange={(e) => update({ kind: e.target.value as PostKind }, true)}
            className="h-9 w-full rounded-md border border-neutral-200 bg-white px-2"
          >
            <option value="journal">Journal</option>
            <option value="fiction">Shelf (fiction)</option>
          </select>
        </Field>

        <Field label="Address">
          <SlugInput slug={post.slug} prefix={path(post.kind, "")} onSave={(slug) => update({ slug }, true)} />
        </Field>

        <Field label="Series">
          <Input value={post.series ?? ""} onChange={(e) => update({ series: e.target.value })} placeholder="e.g. Habitat Highlights" />
        </Field>

        <Field label="Labels">
          <Input
            value={labelsText}
            onChange={(e) => {
              setLabelsText(e.target.value)
              queue({ labels: e.target.value.split(",").map((l) => l.trim()).filter(Boolean) })
            }}
            placeholder="essay, poem"
          />
        </Field>

        {post.kind === "fiction" && (
          <Field label="Spine color">
            <input
              type="color"
              value={post.spine?.color ?? "#1f2937"}
              onChange={(e) => update({ spine: { ...post.spine, color: e.target.value } })}
              className="h-9 w-full cursor-pointer rounded-md border border-neutral-200"
            />
          </Field>
        )}

        <div className="space-y-2 border-t border-neutral-200 pt-5">
          <Button asChild variant="outline" className="w-full">
            <Link href={`/admin/posts/${initial.id}/preview`} target="_blank" onClick={() => flush()}>
              Preview
            </Link>
          </Button>
          <Button variant="outline" className="w-full" onClick={copyForSubstack}>
            Copy for Substack
          </Button>
          <button onClick={remove} className="w-full py-2 text-xs text-neutral-500 hover:text-red-600">
            Delete post
          </button>
        </div>
      </aside>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-neutral-500">{label}</span>
      {children}
    </label>
  )
}

// The slug saves on blur, not per keystroke, so half-typed addresses don't get claimed
function SlugInput({ slug, prefix, onSave }: { slug: string; prefix: string; onSave: (slug: string) => void }) {
  const [value, setValue] = useState(slug)
  useEffect(() => setValue(slug), [slug])
  return (
    <>
      <Input value={value} onChange={(e) => setValue(e.target.value)} onBlur={() => value !== slug && onSave(value)} />
      <p className="mt-1 truncate text-xs text-neutral-500">
        {prefix}
        {slug}
      </p>
    </>
  )
}
