import type React from "react"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "Admin — parkerdemelia.com", robots: { index: false, follow: false } }

// Like /audio, the admin resets the root layout's dark theme to plain white and uses components/audio/ui.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <style>{`html,body{background:#fff;color:#0a0a0a;color-scheme:light}`}</style>
      <div
        className="min-h-screen bg-white text-neutral-950 antialiased"
        style={{ fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif' }}
      >
        {children}
      </div>
    </>
  )
}
