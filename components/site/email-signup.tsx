"use client"

import { useEffect } from "react"
import Script from "next/script"

// "Get new essays by email" → your Substack list (demelia.substack.com), so signups get every essay
// Substack sends. It's the same Supascribe widget as components/subscribe-form.tsx: Substack bot-checks
// its own API, so a plain form can't sign people up. The widget draws its own input and button;
// .subscribe-embed in app/globals.css styles them (the .site rules give them the white-theme look).
const EMBED_ID = "812866268181"
const LOADER = "https://js.supascribe.com/v1/loader/ckLdCXAEpeMlx3kwMBzZDCtTl292.js"

type SupascribeGlobal = { getWidget?: (id: string) => { refresh?: () => void } | undefined }

export function EmailSignup({ className = "" }: { className?: string }) {
  // The loader scans the page once; after a client-side navigation, ask it to draw this box again.
  useEffect(() => {
    const supascribe = (window as unknown as { Supascribe?: SupascribeGlobal }).Supascribe
    supascribe?.getWidget?.(EMBED_ID)?.refresh?.()
  }, [])

  return (
    <div className={`max-w-[440px] ${className}`}>
      <p className="m-0 text-xs font-medium text-subtle">Get new essays by email</p>
      <div className="subscribe-embed mt-1 min-h-9">
        <div data-supascribe-embed-id={EMBED_ID} data-supascribe-subscribe />
      </div>
      <Script src={LOADER} strategy="afterInteractive" />
    </div>
  )
}
