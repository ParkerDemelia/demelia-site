import { notFound } from "next/navigation"
import { getEmail } from "@/lib/admin/emails"
import { configured, NEWSLETTER_FROM } from "@/lib/newsletter"
import { adminEmail } from "@/lib/admin/session"
import { EmailComposer } from "./composer"

export const dynamic = "force-dynamic"

export default async function EmailPage({ params }: { params: { id: string } }) {
  const email = await getEmail(Number(params.id))
  if (!email) notFound()
  return (
    <EmailComposer
      email={{
        id: email.id,
        subject: email.subject,
        preview: email.preview,
        bodyHtml: email.bodyHtml,
        fromPost: email.postId != null,
        sentAt: email.sentAt?.toISOString() ?? null,
        recipients: email.recipients,
      }}
      from={NEWSLETTER_FROM}
      testTo={adminEmail()}
      canSend={configured()}
    />
  )
}
