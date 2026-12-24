import Link from "next/link"
import ReactMarkdown from "react-markdown"
import { getAbout } from "@/lib/about"
import { getBackpacking } from "@/lib/backpacking"
import { getClients } from "@/lib/clients"
import { getCurrently } from "@/lib/currently"
import { excerpt, listPosts } from "@/lib/journal"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { EmailSignup } from "@/components/site/email-signup"
import { Placeholder, SectionTitle } from "@/components/site/section-title"
import { eyebrow } from "@/components/site/site-config"

// The newest journal entry comes from the database: refresh hourly.
export const revalidate = 3600

const tile = "aspect-[16/10] w-full rounded-2xl border border-line"

function Door({ href, title, note, children }: { href: string; title: string; note: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="group block min-w-0">
      {children}
      <h2 className="m-0 mt-4 text-xl font-semibold tracking-[-0.01em] text-ink group-hover:text-subtle">{title} →</h2>
      <p className="m-0 mt-1 text-[15px] leading-relaxed text-subtle">{note}</p>
    </Link>
  )
}

// Who I am, what I'm up to (content/currently.md), then one door each to /work, /travel and /journal. The detail lives on those pages.
export default async function HomePage() {
  const { bio } = getAbout()
  const [client] = getClients()
  const photo = getBackpacking()?.photos.find((p) => p.src)
  const currently = getCurrently()
  const [latest] = await listPosts(["journal"], { limit: 1 })

  return (
    <div className="site min-h-screen font-sans text-sm leading-[1.55]">
      <Header />

      <main className="mx-auto max-w-[1120px] px-4 pb-20 pt-2 sm:px-10">
        <div className="relative h-[440px] overflow-hidden rounded-2xl bg-[#d9dfd3] sm:h-[520px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/site/hero-backyard.jpg"
            alt="Parker standing in a sunny backyard in Maine"
            className="absolute inset-0 block size-full object-cover object-[center_22%]"
          />
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/55 to-transparent" />
          <h1 className="absolute inset-x-0 bottom-16 m-0 pl-[0.3em] text-center text-[clamp(44px,12vw,96px)] font-bold leading-none tracking-[0.3em] text-white">
            PARKER
          </h1>
          <p className={`absolute inset-x-0 bottom-7 m-0 pl-[0.3em] text-center text-[11px] text-white/85 ${eyebrow}`}>
            Writer · Developer · Wanderer
          </p>
        </div>

        <div className="mx-auto max-w-[640px] py-14 text-balance text-center text-[19px] leading-relaxed text-ink-soft sm:py-16">
          <ReactMarkdown
            components={{
              p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
              a: ({ href, children }) => (
                <a href={href} className="font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
                  {children}
                </a>
              ),
            }}
          >
            {bio}
          </ReactMarkdown>
        </div>

        {currently.length > 0 && (
          <section aria-labelledby="currently" className="pb-16 text-center sm:pb-20">
            <SectionTitle id="currently">Currently</SectionTitle>
            <ul className="m-0 mt-6 flex list-none flex-col gap-3 p-0">
              {currently.map((c) => (
                <li key={c} className="text-[19px] leading-relaxed text-ink">
                  <ReactMarkdown
                    components={{
                      p: ({ children }) => <>{children}</>,
                      a: ({ href = "", children }) => (
                        <a
                          href={href}
                          {...(/^https?:/.test(href) && { target: "_blank", rel: "noopener noreferrer" })}
                          className="font-medium underline! decoration-quiet! decoration-1 underline-offset-4 hover:decoration-ink"
                        >
                          {children}
                        </a>
                      ),
                    }}
                  >
                    {c}
                  </ReactMarkdown>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-3">
          <Door href="/work" title="Work" note="Websites for small businesses.">
            {client?.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={client.image} alt={`${client.name} website`} className={`${tile} object-cover object-top`} />
            ) : (
              <Placeholder label="Work" className={`${tile} bg-wash`} />
            )}
          </Door>
          <Door href="/travel" title="Travel" note="Backpacking Latin America, and a van I'm building to live in.">
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo.src} alt={photo.place} className={`${tile} object-cover`} />
            ) : (
              <Placeholder label="Travel" className={`${tile} bg-wash`} />
            )}
          </Door>
          <Door href="/journal" title="Journal" note="Notes from the road, on the way to a book.">
            {/* the newest entry stands in for a picture */}
            <div className={`${tile} flex flex-col justify-center overflow-hidden bg-wash p-6`}>
              {latest && (
                <>
                  <p className="m-0 text-[17px] font-semibold leading-snug text-ink">{latest.title}</p>
                  <p className="m-0 mt-2 line-clamp-3 text-[14px] sm:max-lg:hidden leading-relaxed text-subtle">{latest.subtitle || excerpt(latest.bodyHtml, 240)}</p>
                </>
              )}
            </div>
          </Door>
        </div>

        <div className="mt-20 rounded-2xl border border-line bg-wash p-6 sm:p-8">
          <EmailSignup className="max-w-none" />
        </div>
      </main>

      <Footer />
    </div>
  )
}
