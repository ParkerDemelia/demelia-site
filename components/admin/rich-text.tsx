"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { EditorContent, useEditor, type Editor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import Image from "@tiptap/extension-image"
import { Placeholder } from "@tiptap/extensions"
import { uploadPresigned } from "@vercel/blob/client"
import { Bold, Heading2, Heading3, ImageIcon, Italic, Link2, List, ListOrdered, Minus, Quote, Redo2, Strikethrough, Undo2 } from "lucide-react"
import { spectral } from "@/components/reading/article"
import { cn } from "@/lib/utils"

// The writing surface shared by the post editor and the email composer: Tiptap in the reading look,
// a sticky toolbar, and images pasted, dropped or picked straight into Vercel Blob.

// Phone photos are 4000px+ and several MB; readers never need more than 2000px. GIFs and SVGs stay as they are.
async function shrink(file: File, max = 2000): Promise<File> {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) return file
  const bitmap = await createImageBitmap(file).catch(() => null)
  if (!bitmap || Math.max(bitmap.width, bitmap.height) <= max) return file
  const scale = max / Math.max(bitmap.width, bitmap.height)
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const type = file.type === "image/png" ? "image/png" : "image/jpeg"
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, type, 0.82))
  return blob ? new File([blob], file.name.replace(/\.\w+$/, type === "image/png" ? ".png" : ".jpg"), { type }) : file
}

async function uploadImage(original: File) {
  const file = await shrink(original)
  const name = file.name.replace(/\.[^.]+$/, "").replace(/[^\w-]+/g, "-").slice(0, 60) || "image"
  const ext = file.type.split("/")[1]?.replace("jpeg", "jpg").replace(/[^a-z0-9]/g, "") || "jpg"
  const { url } = await uploadPresigned(`images/${name}.${ext}`, file, { access: "public", handleUploadUrl: "/api/admin/upload" })
  return url
}

export type Save = "saved" | "saving" | "unsaved" | "error"
export const SAVE_LABEL: Record<Save, string> = {
  saved: "Saved",
  saving: "Saving…",
  unsaved: "Unsaved changes",
  error: "Couldn't save — retrying on next change",
}

// Debounced PATCHes to `url`: queue() collects changed fields and sends them 0.8s after typing stops
// (or at once), and anything unsent goes out before the page is left. onSaved gets the server's row.
export function useAutosave<Row>(url: string, onSaved?: (row: Row) => void) {
  const [save, setSave] = useState<Save>("saved")
  const pending = useRef<Record<string, unknown>>({})
  const timer = useRef<ReturnType<typeof setTimeout>>()
  const saved = useRef(onSaved)
  saved.current = onSaved

  const flush = useCallback(async () => {
    clearTimeout(timer.current)
    const body = pending.current
    if (!Object.keys(body).length) return true
    pending.current = {}
    setSave("saving")
    const res = await fetch(url, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null)
    if (!res?.ok) {
      pending.current = { ...body, ...pending.current }
      setSave("error")
      return false
    }
    saved.current?.(await res.json())
    setSave(Object.keys(pending.current).length ? "unsaved" : "saved")
    return true
  }, [url])

  const queue = useCallback(
    (fields: Record<string, unknown>, now = false) => {
      Object.assign(pending.current, fields)
      setSave("unsaved")
      clearTimeout(timer.current)
      timer.current = setTimeout(flush, now ? 0 : 800)
    },
    [flush],
  )

  // drop unsent changes (before deleting the thing they belong to)
  const discard = useCallback(() => {
    clearTimeout(timer.current)
    pending.current = {}
  }, [])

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

  return { save, queue, flush, discard }
}

export function RichTextEditor({
  initialHtml,
  onChange,
  onNote,
  placeholder = "Start writing…",
  editorRef,
}: {
  initialHtml: string
  onChange: (html: string) => void
  onNote: (note: string) => void
  placeholder?: string
  editorRef?: React.MutableRefObject<Editor | null>
}) {
  const own = useRef<Editor | null>(null)
  const ref = editorRef ?? own

  const insertFiles = async (editor: Editor, files: File[], pos?: number) => {
    const images = files.filter((f) => f.type.startsWith("image/"))
    if (!images.length) return false
    onNote(`Uploading ${images.length === 1 ? "image" : `${images.length} images`}…`)
    try {
      for (const file of images) {
        const src = await uploadImage(file)
        const chain = editor.chain().focus()
        ;(pos !== undefined ? chain.insertContentAt(pos, { type: "image", attrs: { src } }) : chain.setImage({ src })).run()
      }
      onNote("")
    } catch (e) {
      onNote(`Upload failed: ${(e as Error).message}`)
    }
    return true
  }

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: true } }),
      Image,
      Placeholder.configure({ placeholder }),
    ],
    content: initialHtml,
    editorProps: {
      attributes: { class: cn("reading-body", spectral.className) },
      handlePaste: (_view, event) => {
        const files = Array.from(event.clipboardData?.files ?? [])
        if (!files.some((f) => f.type.startsWith("image/")) || !ref.current) return false
        insertFiles(ref.current, files)
        return true
      },
      handleDrop: (view, event) => {
        const files = Array.from(event.dataTransfer?.files ?? [])
        if (!files.some((f) => f.type.startsWith("image/")) || !ref.current) return false
        const pos = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos
        insertFiles(ref.current, files, pos)
        return true
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  })
  ref.current = editor

  const fileInput = useRef<HTMLInputElement>(null)

  function setLink() {
    if (!editor) return
    const prev = editor.getAttributes("link").href as string | undefined
    const url = window.prompt("Link", prev ?? "https://")
    if (url === null) return
    if (!url || url === "https://") editor.chain().focus().extendMarkRange("link").unsetLink().run()
    else editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run()
  }

  const tool = (active: boolean) => cn("rounded p-1.5 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950", active && "bg-neutral-100 text-neutral-950")
  const T = ({ on, active = false, label, children }: { on: () => void; active?: boolean; label: string; children: React.ReactNode }) => (
    <button type="button" onClick={on} className={tool(active)} title={label} aria-label={label}>
      {children}
    </button>
  )

  return (
    <>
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
    </>
  )
}
