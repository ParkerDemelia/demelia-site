import { notFound } from "next/navigation"
import { buildEmail, getEmail } from "@/lib/admin/emails"

export const dynamic = "force-dynamic"

// The email exactly as it will be sent, in a frame so the site's styles don't touch it
export default async function EmailPreview({ params }: { params: { id: string } }) {
  const email = await getEmail(Number(params.id))
  if (!email) notFound()
  const { html } = await buildEmail(email)
  return (
    <div className="space-y-3">
      <p className="text-center text-xs uppercase tracking-[0.2em] text-neutral-400">Email preview{email.preview ? ` · inbox snippet: “${email.preview}”` : ""}</p>
      <iframe
        title="Email preview"
        srcDoc={html.replaceAll("{{{RESEND_UNSUBSCRIBE_URL}}}", "#")}
        sandbox="allow-popups"
        className="mx-auto block h-[80vh] w-full max-w-[680px] rounded-md border border-neutral-200"
      />
    </div>
  )
}
