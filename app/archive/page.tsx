import { getArchive } from "@/lib/archive"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { ArchiveList } from "@/components/site/archive-list"
import { EmailSignup } from "@/components/site/email-signup"
import { SectionTitle } from "@/components/site/section-title"

export const metadata = { title: "Archive — Parker Demelia" }

// YouTube and the podcast feed are fetched — refresh hourly. Writing comes from the database.
export const revalidate = 3600

export default async function ArchivePage() {
  const items = await getArchive()

  return (
    <div className="site min-h-screen font-sans text-sm leading-[1.55]">
      <Header active="Archive" />

      <main className="mx-auto max-w-[760px] px-4 pb-16 pt-10 sm:px-10">
        <SectionTitle as="h1">Archive</SectionTitle>
        <p className="mt-2 text-[15px] text-quiet">Everything I&apos;ve made: writing, videos, episodes and projects, newest first.</p>

        <ArchiveList items={items} />

        <div className="mt-10 rounded-xl border border-line bg-wash p-6">
          <EmailSignup className="max-w-none" />
        </div>
      </main>

      <Footer />
    </div>
  )
}
