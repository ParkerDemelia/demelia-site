"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, X } from "lucide-react"

type Photo = { src: string; alt: string }

// Wrap a page section: click any photo inside to see it fullscreen, ←/→ (or the buttons, or a swipe)
// to step through every photo in the section in page order (each once), Esc or a click on the backdrop to close.
// Images inside [data-no-zoom] are skipped.
export function PhotoViewer({ children, className }: { children: React.ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [index, setIndex] = useState<number | null>(null)
  const touch = useRef<number | null>(null)

  const all = () =>
    Array.from(root.current?.querySelectorAll<HTMLImageElement>("img") ?? []).filter((img) => !img.closest("[data-no-zoom]"))

  const open = (e: React.MouseEvent) => {
    const img = (e.target as HTMLElement).closest("img")
    if (!img || img.closest("[data-no-zoom]")) return
    // the same photo can appear twice (a story photo is also in the camera roll): step through each once
    const seen = new Map<string, Photo>()
    for (const x of all()) {
      const src = x.currentSrc || x.src
      if (!seen.has(src) || (!seen.get(src)!.alt && x.alt)) seen.set(src, { src, alt: x.alt })
    }
    const list = [...seen.values()]
    const i = list.findIndex((p) => p.src === (img.currentSrc || img.src))
    if (i < 0) return
    setPhotos(list)
    setIndex(i)
  }

  const close = useCallback(() => setIndex(null), [])
  const step = useCallback((d: number) => setIndex((i) => (i == null ? i : (i + d + photos.length) % photos.length)), [photos.length])

  useEffect(() => {
    if (index == null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close()
      else if (e.key === "ArrowRight") step(1)
      else if (e.key === "ArrowLeft") step(-1)
    }
    const overflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = overflow
      window.removeEventListener("keydown", onKey)
    }
  }, [index, close, step])

  const photo = index == null ? null : photos[index]

  return (
    <div ref={root} onClick={open} className={`[&_img]:cursor-zoom-in ${className ?? ""}`}>
      {children}

      {photo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={photo.alt || "Photo"}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4 sm:p-10"
          onClick={(e) => {
            e.stopPropagation()
            if (e.target === e.currentTarget) close()
          }}
          onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touch.current == null) return
            const dx = e.changedTouches[0].clientX - touch.current
            if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1)
            touch.current = null
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.src} alt={photo.alt} className="max-h-[82vh] max-w-full rounded-lg object-contain" />
          <p className="m-0 mt-4 text-center text-[13px] text-white/70">
            {photo.alt && <span className="text-white">{photo.alt}</span>}
            {photo.alt && " · "}
            {index! + 1} / {photos.length}
          </p>

          <button type="button" onClick={close} aria-label="Close" className="absolute right-4 top-4 cursor-pointer rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white">
            <X className="size-6" />
          </button>
          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous photo"
                className="absolute left-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white sm:left-4"
              >
                <ChevronLeft className="size-8" />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next photo"
                className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white sm:right-4"
              >
                <ChevronRight className="size-8" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
