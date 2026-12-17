"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button, Input } from "@/components/audio/ui"
import { RichTextEditor, SAVE_LABEL, useAutosave } from "@/components/admin/rich-text"
import { MODELS, transcribe, type Model, type Progress } from "@/components/admin/transcribe"
import { claudePrompt, parseClaudeReply } from "@/components/admin/claude-prompt"

type Episode = {
  id: number
  title: string
  slug: string
  date: string
  url: string
  notes: string
  takeaways: string
  summary: string
  youtubeUrl: string
  transcript: string
  hidden: boolean
}

const label = "flex flex-col gap-1 text-xs font-medium text-neutral-500"
const area = "w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm leading-relaxed text-neutral-950 outline-none focus:border-neutral-400"

const STAGE: Record<Progress["stage"], string> = {
  download: "Downloading the audio",
  decode: "Reading the audio",
  model: "Loading Whisper (first time only: a few hundred MB)",
  transcribe: "Transcribing",
}

export function EpisodeEditor({ episode: initial, site }: { episode: Episode; site: string }) {
  const router = useRouter()
  const [ep, setEp] = useState(initial)
  const [note, setNote] = useState("")
  const [model, setModel] = useState<Model>(MODELS[0].id)
  const [progress, setProgress] = useState<Progress | null>(null)
  const [busy, setBusy] = useState(false)
  const [pasting, setPasting] = useState(false)
  const [reply, setReply] = useState("")
  const [manual, setManual] = useState("")
  const stop = useRef<AbortController | null>(null)
  const { save, queue, flush } = useAutosave<{ slug: string }>(`/api/admin/episodes/${initial.id}`, (row) =>
    setEp((e) => ({ ...e, slug: row.slug })),
  )

  const update = (fields: Partial<Episode>, now = false) => {
    setEp((e) => ({ ...e, ...fields }))
    queue(fields, now)
  }

  async function runTranscript() {
    if (ep.transcript && !window.confirm("Replace the transcript that's there now?")) return
    const ctl = new AbortController()
    stop.current = ctl
    setNote("")
    setProgress({ stage: "download", pct: 0 })
    try {
      const text = await transcribe(ep.url, model, setProgress, ctl.signal)
      update({ transcript: text }, true)
      setNote("Transcript done and saved. Read it through and fix names Whisper got wrong.")
    } catch (e) {
      setNote(`Transcript stopped: ${(e as Error).message}`)
    } finally {
      setProgress(null)
      stop.current = null
    }
  }

  // Copy for Claude: copies a prompt plus the transcript to paste into claude.ai; Claude's reply is pasted back
  // into the box that opens, and split into the transcript, summary and takeaways (saved like any other edit).
  async function copyForClaude() {
    const prompt = claudePrompt(ep.title, ep.transcript)
    setReply("")
    setPasting(true)
    try {
      await navigator.clipboard.writeText(prompt)
      setManual("")
      setNote("Copied. Paste it into Claude, then paste Claude's whole reply into the box under the transcript.")
    } catch {
      // Clipboard blocked (e.g. the tab isn't focused): show the prompt to copy by hand
      setManual(prompt)
      setNote("Couldn't reach the clipboard: copy the prompt from the box under the transcript.")
    }
  }

  function applyReply() {
    const parsed = parseClaudeReply(reply)
    if (!parsed) return setNote("That reply is missing a part (SUMMARY, TAKEAWAYS or TRANSCRIPT). Paste Claude's whole reply.")
    update(parsed, true)
    setPasting(false)
    setReply("")
    setNote("Saved Claude's transcript, summary and takeaways. Read them through before sharing.")
  }

  async function weekly() {
    setBusy(true)
    if (!(await flush())) return setBusy(false)
    const res = await fetch("/api/admin/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ weekly: true, episodeId: ep.id }),
    })
    const { id } = await res.json()
    router.push(`/admin/emails/${id}`)
  }

  const publicUrl = `/audio/${ep.slug}`

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_260px]">
      <div className="min-w-0">
        <div className="mb-4 flex items-center justify-between text-sm text-neutral-500">
          <Link href="/admin/episodes" className="hover:text-neutral-950">
            ← Episodes
          </Link>
          <span>{SAVE_LABEL[save]}</span>
        </div>
        <textarea
          value={ep.title}
          onChange={(e) => update({ title: e.target.value.replace(/\n/g, " ") })}
          rows={1}
          placeholder="Episode title"
          className="w-full resize-none border-0 bg-transparent text-3xl font-semibold tracking-tight outline-none"
        />
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <audio src={ep.url} controls preload="metadata" className="mt-4 w-full" />

        <h2 className="mt-8 text-sm font-semibold">Show notes</h2>
        <p className="mt-1 text-xs text-neutral-500">What the episode is about, guests, links. Shown on the episode page, in podcast apps and in the weekly email.</p>
        <div className="mt-3 rounded-md border border-neutral-200 px-4">
          <RichTextEditor initialHtml={ep.notes} onChange={(html) => update({ notes: html })} onNote={setNote} placeholder="Show notes…" />
        </div>

        <h2 className="mt-8 text-sm font-semibold">Summary</h2>
        <p className="mt-1 text-xs text-neutral-500">Two sentences, shown right under the player on the episode page.</p>
        <textarea
          value={ep.summary}
          onChange={(e) => update({ summary: e.target.value })}
          rows={3}
          placeholder="What this episode is about, in two sentences."
          className={`${area} mt-3`}
        />

        <h2 className="mt-8 text-sm font-semibold">Key takeaways</h2>
        <p className="mt-1 text-xs text-neutral-500">One per line. They become a list on the episode page and in the weekly email.</p>
        <textarea
          value={ep.takeaways}
          onChange={(e) => update({ takeaways: e.target.value })}
          rows={5}
          placeholder={"Walking is the best thinking time\nSay yes to the side quest"}
          className={`${area} mt-3`}
        />

        <div className="mt-8 flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-sm font-semibold">Transcript</h2>
          <div className="flex items-center gap-2">
            <select
              value={model}
              onChange={(e) => setModel(e.target.value as Model)}
              disabled={!!progress}
              className="h-8 rounded-md border border-neutral-200 bg-white px-2 text-sm"
              aria-label="Transcription model"
            >
              {MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
            {progress ? (
              <Button variant="outline" size="sm" onClick={() => stop.current?.abort()}>
                Stop
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={runTranscript} disabled={!ep.url}>
                {ep.transcript ? "Transcribe again" : "Transcribe"}
              </Button>
            )}
            <Button size="sm" onClick={copyForClaude} disabled={!ep.transcript.trim() || !!progress}>
              Copy for Claude
            </Button>
          </div>
        </div>
        <p className="mt-1 text-xs text-neutral-500">
          Free: Whisper runs here in your browser, so keep this tab open. Roughly a few minutes per hour of audio with a GPU, longer without.
          Then Copy for Claude copies a prompt with the transcript: paste it into Claude, and paste the reply back to get a tidier transcript (filler out, paragraphs and headings in, your words kept), the summary and takeaways.
        </p>
        {progress && (
          <div className="mt-3">
            <p className="text-xs text-neutral-600">
              {STAGE[progress.stage]}… {Math.round(progress.pct)}%
            </p>
            <div className="mt-1 h-1 overflow-hidden rounded bg-neutral-100">
              <div className="h-full bg-neutral-900 transition-all" style={{ width: `${progress.pct}%` }} />
            </div>
          </div>
        )}
        <textarea
          value={progress?.text ?? ep.transcript}
          onChange={(e) => update({ transcript: e.target.value })}
          readOnly={!!progress}
          rows={12}
          placeholder="Transcribe, or paste a transcript here."
          className={`${area} mt-3 font-mono text-xs`}
        />
        {pasting && (
          <div className="mt-4 rounded-md border border-neutral-200 bg-neutral-50 p-3">
            {manual && (
              <>
                <p className="text-xs font-medium text-neutral-600">1. Copy this into Claude</p>
                <textarea
                  value={manual}
                  readOnly
                  rows={4}
                  onFocus={(e) => e.currentTarget.select()}
                  className={`${area} mt-2 mb-4 font-mono text-xs`}
                />
              </>
            )}
            <p className="text-xs font-medium text-neutral-600">{manual ? "2. " : ""}Claude&apos;s reply</p>
            <textarea
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              rows={6}
              autoFocus
              placeholder="Paste Claude's whole reply here (it starts with === SUMMARY ===)."
              className={`${area} mt-2 font-mono text-xs`}
            />
            <div className="mt-2 flex gap-2">
              <Button size="sm" onClick={applyReply} disabled={!reply.trim()}>
                Use this reply
              </Button>
              <Button size="sm" variant="outline" onClick={() => setPasting(false)}>
                Cancel
              </Button>
            </div>
            <p className="mt-2 text-xs text-neutral-500">This replaces the transcript, summary and takeaways above.</p>
          </div>
        )}
      </div>

      <aside className="flex flex-col gap-4 text-sm lg:pt-10">
        <label className={label}>
          Date
          <Input type="date" value={ep.date} onChange={(e) => update({ date: e.target.value })} />
        </label>
        <label className={label}>
          Address
          <Input value={ep.slug} onChange={(e) => setEp((x) => ({ ...x, slug: e.target.value }))} onBlur={(e) => queue({ slug: e.target.value }, true)} />
          <span className="font-normal text-neutral-400">{site.replace(/^https:\/\//, "")}/audio/{ep.slug}</span>
        </label>
        <label className={label}>
          YouTube link (optional)
          <Input value={ep.youtubeUrl} placeholder="https://youtu.be/…" onChange={(e) => update({ youtubeUrl: e.target.value })} />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={ep.hidden} onChange={(e) => update({ hidden: e.target.checked }, true)} />
          Hide from the site and the feed
        </label>
        <div className="flex flex-col gap-2 border-t border-neutral-200 pt-4">
          {!ep.hidden && (
            <a href={publicUrl} target="_blank" rel="noreferrer" className="text-neutral-600 underline-offset-4 hover:underline">
              View the episode page ↗
            </a>
          )}
          <Button onClick={weekly} disabled={busy}>
            Start the weekly email
          </Button>
          <p className="text-xs text-neutral-500">A draft with your note, this episode, its takeaways and this week&apos;s writing. Nothing sends until you send it.</p>
        </div>
        {note && <p className="text-xs text-neutral-600">{note}</p>}
      </aside>
    </div>
  )
}
