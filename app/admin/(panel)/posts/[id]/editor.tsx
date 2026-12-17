"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { EditorContent, useEditor, type Editor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import Image from "@tiptap/extension-image"
import { Placeholder } from "@tiptap/extensions"
import { uploadPresigned } from "@vercel/blob/client"
import {
  Bold,
  Heading2,
  Heading3,
  ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Undo2,
} from "lucide-react"
import { Button, Input } from "@/components/audio/ui"
import { spectral } from "@/components/reading/article"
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

const SITE = "https://parkerdemelia.com"
const STATUSES: { value: PostStatus; label: string; hint: string }[] = [
  { value: "draft", label: "Draft", hint: "Only here in the admin." },
  { value: "scheduled", label: "Scheduled", hint: "Goes live on the date below." },
  { value: "published", label: "Published", hint: "On the site, in lists and feeds." },
  { value: "unlisted", label: "Unlisted", hint: "Anyone with the link; left out of lists." },
  { value: "private", label: "Private", hint: "Only you, signed in." },
]
const path = (kind: PostKind, slug: string) => `/${kind === "fiction" ? "shelf" : "journal"}/${slug}`

type Save = "saved" | "saving" | "unsaved" | "error"

async function uploadImage(file: File) {
  const name = file.name.replace(/\.[^.]+$/, "").replace(/[^\w-]+/g, "-").slice(0, 60) || "image"
  const ext = file.type.split("/")[1]?.replace("jpeg", "jpg").replace(/[^a-z0-9]/g, "") || "jpg"
  const { url } = await uploadPresigned(`images/${name}.${ext}`, file, { access: "public", handleUploadUrl: "/api/admin/upload" })
  return url
}

export function PostEditor({ post: initial }: { post: Post }) {
  const router = useRouter()
  const [post, setPost] = useState(initial)
  const [save, setSave] = useState<Save>("saved")
  const [note, setNote] = useState("")
  const [labelsText, setLabelsText] = useState(initial.labels.join(", "))
  const pending = useRef<Record<string, unknown>>({})
  const timer = useRef<ReturnType<typeof setTimeout>>()

  const flush = useCallback(async () => {
    clearTimeout(timer.current)
    const body = pending.current
    if (!Object.keys(body).length) return
    pending.current = {}
    setSave("saving")
    const res = await fetch(`/api/admin/posts/${initial.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null)
    if (!res?.ok) {
      pending.current = { ...body, ...pending.current }
      return setSave("error")
    }
    const row = await res.json()
    // the server owns slug and date (it can change them); keep what's being typed
    setPost((p) => ({ ...p, slug: row.slug, publishedAt: row.publishedAt, status: row.status }))
    setSave(Object.keys(pending.current).length ? "unsaved" : "saved")
  }, [initial.id])

  const queue = useCallback(
    (fields: Record<string, unknown>, now = false) => {
      Object.assign(pending.current, fields)
      setSave("unsaved")
      clearTimeout(timer.current)
      timer.current = setTimeout(flush, now ? 0 : 800)
    },
    [flush],
  )

  const update = (fields: Partial<Post>, now = false) => {
    setPost((p) => ({ ...p, ...fields }))
    queue(fields, now)
  }

  // save before leaving the page
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (Object.keys(pending.current).length) {
        flush()
        e.preventDefault()
      }
    }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [flush])

  const insertFiles = async (editor: Editor, files: File[], pos?: number) => {
    const images = files.filter((f) => f.type.startsWith("image/"))
    if (!images.length) return false
    setNote(`Uploading ${images.length === 1 ? "image" : `${images.length} images`}…`)
    try {
      for (const file of images) {
        const src = await uploadImage(file)
        const chain = editor.chain().focus()
        ;(pos !== undefined ? chain.insertContentAt(pos, { type: "image", attrs: { src } }) : chain.setImage({ src })).run()
      }
      setNote("")
    } catch (e) {
      setNote(`Upload failed: ${(e as Error).message}`)
    }
    return true
  }

  const editorRef = useRef<Editor | null>(null)
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: true } }),
      Image,
      Placeholder.configure({ placeholder: "Start writing…" }),
    ],
    content: initial.bodyHtml,
    editorProps: {
      attributes: { class: cn("reading-body", spectral.className) },
      handlePaste: (_view, event) => {
        const files = Array.from(event.clipboardData?.files ?? [])
        if (!files.some((f) => f.type.startsWith("image/")) || !editorRef.current) return false
        insertFiles(editorRef.current, files)
        return true
      },
      handleDrop: (view, event) => {
        const files = Array.from(event.dataTransfer?.files ?? [])
        if (!files.some((f) => f.type.startsWith("image/")) || !editorRef.current) return false
        const pos = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos
        insertFiles(editorRef.current, files, pos)
        return true
      },
    },
    onUpdate: ({ editor }) => queue({ bodyHtml: editor.getHTML() }),
  })
  editorRef.current = editor

  const fileInput = useRef<HTMLInputElement>(null)

  function setLink() {
    if (!editor) return
    const prev = editor.getAttributes("link").href as string | undefined
    const url = window.prompt("Link", prev ?? "https://")
    if (url === null) return
    if (!url || url === "https://") editor.chain().focus().extendMarkRange("link").unsetLink().run()
    else editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run()
  }

  async function copyForSubstack() {
    const url = `${SITE}${path(post.kind, post.slug)}`
    const html = `${editor?.getHTML() ?? post.bodyHtml}<hr><p><em>Originally published at <a href="${url}">parkerdemelia.com</a>.</em></p>`
    const text = `${editor?.getText() ?? ""}\n\nOriginally published at ${url}`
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
    clearTimeout(timer.current)
    pending.current = {}
    await fetch(`/api/admin/posts/${initial.id}`, { method: "DELETE" })
    router.push("/admin/posts")
    router.refresh()
  }

  const date = post.publishedAt ? post.publishedAt.slice(0, 10) : ""
  const tool = (active: boolean) => cn("rounded p-1.5 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950", active && "bg-neutral-100 text-neutral-950")
  const T = ({ on, active = false, label, children }: { on: () => void; active?: boolean; label: string; children: React.ReactNode }) => (
    <button type="button" onClick={on} className={tool(active)} title={label} aria-label={label}>
      {children}
    </button>
  )

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_260px]">
      <div className="min-w-0">
        <div className="mb-4 flex items-center justify-between text-sm text-neutral-500">
          <Link href="/admin/posts" className="hover:text-neutral-950">
            ← Posts
          </Link>
          <span className={cn(save === "error" && "text-red-600")} aria-live="polite">
            {{ saved: "Saved", saving: "Saving…", unsaved: "Unsaved changes", error: "Couldn't save — retrying on next change" }[save]}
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

          <div className="sticky top-0 z-10 my-4 flex flex-wrap items-center gap-0.5 border-y border-neutral-200 bg-white py-1">
            {editor && (
              <>
                <T label="Bold" on={() => editor.chain().focus().toggleBold().run()} active={editor.isActive("bold")}>
                  <Bold className="size-4" />
                </T>
                <T label="Italic" on={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive("italic")}>
                  <Italic className="size-4" />
                </T>
                <T label="Strikethrough" on={() => editor.chain().focus().toggleStrike().run()} active={editor.isActive("strike")}>
                  <Strikethrough className="size-4" />
                </T>
                <T label="Link" on={setLink} active={editor.isActive("link")}>
                  <Link2 className="size-4" />
                </T>
                <span className="mx-1 h-4 w-px bg-neutral-200" />
                <T label="Heading" on={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} active={editor.isActive("heading", { level: 2 })}>
                  <Heading2 className="size-4" />
                </T>
                <T label="Subheading" on={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} active={editor.isActive("heading", { level: 3 })}>
                  <Heading3 className="size-4" />
                </T>
                <T label="Quote" on={() => editor.chain().focus().toggleBlockquote().run()} active={editor.isActive("blockquote")}>
                  <Quote className="size-4" />
                </T>
                <T label="Bulleted list" on={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive("bulletList")}>
                  <List className="size-4" />
                </T>
                <T label="Numbered list" on={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive("orderedList")}>
                  <ListOrdered className="size-4" />
                </T>
                <T label="Divider" on={() => editor.chain().focus().setHorizontalRule().run()}>
                  <Minus className="size-4" />
                </T>
                <T label="Image" on={() => fileInput.current?.click()}>
                  <ImageIcon className="size-4" />
                </T>
                <span className="mx-1 h-4 w-px bg-neutral-200" />
                <T label="Undo" on={() => editor.chain().focus().undo().run()}>
                  <Undo2 className="size-4" />
                </T>
                <T label="Redo" on={() => editor.chain().focus().redo().run()}>
                  <Redo2 className="size-4" />
                </T>
              </>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => {
                if (editor && e.target.files) insertFiles(editor, Array.from(e.target.files))
                e.target.value = ""
              }}
            />
          </div>
          <EditorContent editor={editor} />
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
