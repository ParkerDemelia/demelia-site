"use client"

import { useEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, Play } from "lucide-react"

export type Video = { key: string; href: string; thumbnail: string; title: string; meta?: string }

// A YouTube thumbnail with a play badge, the title and one quiet line under it. Opens on YouTube.
export function VideoCard({ href, thumbnail, title, meta }: Omit<Video, "key">) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="group block min-w-0">
      <div className="relative overflow-hidden rounded-xl bg-tint">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thumbnail} alt="" loading="lazy" className="aspect-video w-full object-cover transition-opacity group-hover:opacity-90" />
        <span className="absolute bottom-3 left-3 flex size-10 items-center justify-center rounded-full bg-white/95 text-ink shadow-sm">
          <Play aria-hidden="true" className="size-4 translate-x-px fill-current" />
        </span>
      </div>
      <p className="m-0 mt-3 text-[16px] font-medium leading-snug text-ink group-hover:text-subtle">{title}</p>
      {meta && <p className="m-0 mt-1 text-[13px] text-quiet">{meta}</p>}
    </a>
  )
}

// Three cards across (one and a bit on phones), swiped or scrolled sideways, with arrows to page through.
export function VideoCarousel({ videos, label }: { videos: Video[]; label: string }) {
  const track = useRef<HTMLDivElement>(null)
  const [edge, setEdge] = useState({ start: true, end: videos.length <= 3 })

  const update = () => {
    const t = track.current
    if (!t) return
    setEdge({ start: t.scrollLeft <= 4, end: t.scrollLeft + t.clientWidth >= t.scrollWidth - 4 })
  }
  useEffect(update, [videos.length])

  const page = (dir: 1 | -1) => track.current?.scrollBy({ left: dir * track.current.clientWidth, behavior: "smooth" })
  const arrow = "flex size-8 items-center justify-center rounded-full border border-line text-ink transition-opacity hover:bg-tint disabled:opacity-30"

  return (
    <div className="mt-5">
      <div
        ref={track}
        onScroll={update}
        role="region"
        aria-label={label}
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:scroll-px-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {videos.map(({ key, ...v }) => (
          <div key={key} className="w-[82%] flex-none snap-start sm:w-[calc((100%-2rem)/3)]">
            <VideoCard {...v} />
          </div>
        ))}
      </div>
      {videos.length > 3 && (
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className={arrow} onClick={() => page(-1)} disabled={edge.start} aria-label="Previous videos">
            <ChevronLeft className="size-4" />
          </button>
          <button type="button" className={arrow} onClick={() => page(1)} disabled={edge.end} aria-label="Next videos">
            <ChevronRight className="size-4" />
          </button>
        </div>
      )}
    </div>
  )
}
