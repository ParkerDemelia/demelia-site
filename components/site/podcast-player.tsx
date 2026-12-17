"use client"

import { useEffect, useRef, useState } from "react"
import { Pause, Play } from "lucide-react"

const clock = (s: number) => {
  if (!Number.isFinite(s)) return "--:--"
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = Math.floor(s % 60)
    .toString()
    .padStart(2, "0")
  return h ? `${h}:${m.toString().padStart(2, "0")}:${sec}` : `${m}:${sec}`
}

// The latest episode, playable in place. Click or drag the bar (or its handle) to seek; ←/→ jump 15s.
// href: the episode page (show notes, takeaways, transcript), linked top right as "Read more"
export function PodcastPlayer({ title, date, src, href }: { title: string; date: string; src: string; href?: string }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [length, setLength] = useState(Number.NaN)

  // the server-rendered <audio> can load its metadata before React hydrates and attaches
  // onLoadedMetadata, so read whatever it already knows on mount
  useEffect(() => {
    const a = audio.current
    if (!a) return
    if (Number.isFinite(a.duration)) setLength(a.duration)
    setTime(a.currentTime)
  }, [])

  const toggle = () => {
    const a = audio.current
    if (!a) return
    if (a.paused) a.play().catch(() => setPlaying(false))
    else a.pause()
  }

  const seek = (e: React.PointerEvent<HTMLDivElement>) => {
    const a = audio.current
    if (!a || !Number.isFinite(a.duration)) return
    const box = e.currentTarget.getBoundingClientRect()
    a.currentTime = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)) * a.duration
    setTime(a.currentTime)
    setLength(a.duration)
  }

  const pct = Number.isFinite(length) && length > 0 ? (time / length) * 100 : 0

  return (
    <div className="mt-6 flex flex-wrap items-center gap-5 rounded-xl border border-line p-5">
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setLength(e.currentTarget.duration)}
        onDurationChange={(e) => setLength(e.currentTarget.duration)}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pause latest episode" : "Play latest episode"}
        className="flex size-12 flex-none cursor-pointer items-center justify-center rounded-full bg-ink text-white hover:bg-ink-soft"
      >
        {playing ? <Pause className="size-4" fill="currentColor" /> : <Play className="ml-0.5 size-4" fill="currentColor" />}
      </button>
      <div className="min-w-0 flex-[1_1_300px]">
        <div className="flex items-baseline justify-between gap-3">
          <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.25em] text-quiet">Latest · {date}</p>
          {href && (
            <a href={href} className="flex-none text-[13px] text-quiet hover:text-ink">
              Read more →
            </a>
          )}
        </div>
        <p className="mt-1 text-[15px] font-semibold">{title}</p>
        <div className="mt-2.5 flex items-center gap-2.5 text-xs text-quiet tabular-nums">
          <span>{clock(time)}</span>
          <div
            role="slider"
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(length) || 0}
            aria-valuenow={Math.round(time)}
            tabIndex={0}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              seek(e)
            }}
            onPointerMove={(e) => e.buttons && seek(e)}
            onKeyDown={(e) => {
              const a = audio.current
              if (!a) return
              if (e.key === "ArrowRight") a.currentTime += 15
              if (e.key === "ArrowLeft") a.currentTime -= 15
            }}
            // a tall, invisible hit area around a 4px track; touch-none so dragging on a phone seeks instead of scrolling
            className="group/seek relative flex h-5 flex-1 cursor-pointer touch-none items-center outline-none"
          >
            <div className="relative h-1 w-full rounded-full bg-hairline">
              <div className="absolute inset-y-0 left-0 rounded-full bg-ink" style={{ width: `${pct}%` }} />
            </div>
            <div
              aria-hidden="true"
              className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink shadow-[0_0_0_3px_white] transition-transform group-hover/seek:scale-125 group-focus-visible/seek:scale-125"
              style={{ left: `${pct}%` }}
            />
          </div>
          <span>{clock(length)}</span>
        </div>
      </div>
    </div>
  )
}
