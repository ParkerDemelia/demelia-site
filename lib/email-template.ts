import sanitizeHtml from "sanitize-html"
import { SITE_URL } from "@/lib/admin/posts"

// Turns an email written in /admin/emails into email-client HTML in the site's reading style:
// serif body, bold sans title, 600px column, gold accents. Email clients ignore <style> tags and most
// CSS, so every element gets its styles inline. {{{RESEND_UNSUBSCRIBE_URL}}} is filled in by Resend.

const SERIF = "Spectral, Georgia, 'Times New Roman', serif"
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif"
const GOLD = "#C7861A"

const STYLE: Record<string, string> = {
  p: `margin:0 0 20px;font-family:${SERIF};font-size:18px;line-height:1.65;color:#262626;`,
  h2: `margin:32px 0 14px;font-family:${SANS};font-size:24px;line-height:1.25;font-weight:700;color:#0a0a0a;`,
  h3: `margin:28px 0 12px;font-family:${SANS};font-size:20px;line-height:1.3;font-weight:700;color:#0a0a0a;`,
  h4: `margin:24px 0 10px;font-family:${SANS};font-size:17px;line-height:1.3;font-weight:700;color:#0a0a0a;`,
  blockquote: `margin:0 0 20px;padding:0 0 0 18px;border-left:3px solid ${GOLD};font-style:italic;color:#404040;`,
  ul: `margin:0 0 20px;padding:0 0 0 24px;font-family:${SERIF};font-size:18px;line-height:1.65;color:#262626;`,
  ol: `margin:0 0 20px;padding:0 0 0 24px;font-family:${SERIF};font-size:18px;line-height:1.65;color:#262626;`,
  li: "margin:0 0 6px;",
  a: `color:#262626;text-decoration:underline;text-decoration-color:${GOLD};`,
  img: "display:block;width:100%;max-width:600px;height:auto;border:0;border-radius:4px;",
  figure: "margin:28px 0;",
  figcaption: `margin:8px 0 0;font-family:${SANS};font-size:13px;line-height:1.4;color:#737373;text-align:center;`,
  hr: "border:0;border-top:1px solid #e5e5e5;margin:32px 0;",
  code: "font-family:Menlo,Consolas,monospace;font-size:15px;background:#f5f5f5;padding:1px 4px;",
}

function inline(bodyHtml: string) {
  return sanitizeHtml(bodyHtml, {
    allowedTags: ["p", "br", "hr", "h2", "h3", "h4", "blockquote", "ul", "ol", "li", "a", "em", "strong", "b", "i", "s", "code", "figure", "figcaption", "img"],
    allowedAttributes: { a: ["href", "style"], img: ["src", "alt", "width", "style"], "*": ["style"] },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: Object.fromEntries(
      Object.entries(STYLE).map(([tag, style]) => [
        tag,
        (tagName: string, attribs: Record<string, string>) => {
          const extra: Record<string, string> = tag === "img" ? { width: "600", alt: attribs.alt ?? "" } : {}
          return { tagName, attribs: { ...attribs, ...extra, style } }
        },
      ]),
    ),
  })
    // paragraphs inside quotes and list items shouldn't add their own bottom margin
    .replace(/<blockquote([^>]*)>\s*<p style="margin:0 0 20px;/g, '<blockquote$1><p style="margin:0;')
    .replace(/<li([^>]*)>\s*<p style="margin:0 0 20px;/g, '<li$1><p style="margin:0;')
}

export function emailText(bodyHtml: string) {
  return bodyHtml
    .replace(/<a [^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/g, "$2 ($1)")
    .replace(/<\/(p|h2|h3|h4|blockquote|li|figure)>/g, "\n\n")
    .replace(/<li[^>]*>/g, "• ")
    .replace(/<br\s*\/?>/g, "\n")
    .replace(/<hr[^>]*>/g, "\n* * *\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

export type EmailInput = { subject: string; preview?: string | null; bodyHtml: string; postUrl?: string | null; date?: Date }

export function renderEmail({ subject, preview, bodyHtml, postUrl, date = new Date() }: EmailInput) {
  const when = date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Los_Angeles" })
  const readOnSite = postUrl
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 8px;"><tr><td bgcolor="#0a0a0a" style="background-color:#0a0a0a;border-radius:6px;"><a href="${esc(postUrl)}" style="display:inline-block;padding-top:11px;padding-bottom:11px;padding-left:18px;padding-right:18px;font-family:${SANS};font-size:14px;font-weight:600;line-height:1;color:#ffffff;text-decoration:none;">Read on parkerdemelia.com</a></td></tr></table>`
    : ""

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<title>${esc(subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=Spectral:ital,wght@0,400;0,600;1,400&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background-color:#ffffff;">
${preview ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#ffffff;">${esc(preview)}${"&#847;&zwnj;&nbsp;".repeat(40)}</div>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="background-color:#ffffff;">
<tr><td align="center" style="padding-top:32px;padding-bottom:40px;padding-left:20px;padding-right:20px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">
<tr><td style="padding-bottom:28px;">
<a href="${SITE_URL}" style="font-family:${SANS};font-size:11px;font-weight:700;letter-spacing:3px;line-height:1;color:#0a0a0a;text-decoration:none;text-transform:uppercase;">Parker Demelia</a>
</td></tr>
<tr><td>
<h1 style="margin:0;font-family:${SANS};font-size:32px;line-height:1.15;font-weight:700;color:#0a0a0a;">${esc(subject)}</h1>
<p style="margin:14px 0 28px;padding-top:12px;padding-bottom:12px;border-top:1px solid #e5e5e5;border-bottom:1px solid #e5e5e5;font-family:${SANS};font-size:13px;line-height:1.4;color:#737373;">Parker Demelia · ${when}</p>
</td></tr>
<tr><td>
${inline(bodyHtml)}
${readOnSite}
</td></tr>
<tr><td style="padding-top:36px;">
<p style="margin:0;padding-top:20px;border-top:1px solid #e5e5e5;font-family:${SANS};font-size:12px;line-height:1.6;color:#a3a3a3;">You're getting this because you signed up at <a href="${SITE_URL}" style="color:#737373;text-decoration:underline;">parkerdemelia.com</a>. Reply any time — it comes straight to me. <a href="{{{RESEND_UNSUBSCRIBE_URL}}}" style="color:#737373;text-decoration:underline;">Unsubscribe</a></p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`

  const text = `${subject}\nParker Demelia · ${when}\n\n${emailText(bodyHtml)}${postUrl ? `\n\nRead on parkerdemelia.com: ${postUrl}` : ""}\n\n---\nYou're getting this because you signed up at parkerdemelia.com. Reply any time.\nUnsubscribe: {{{RESEND_UNSUBSCRIBE_URL}}}`

  return { html, text }
}
