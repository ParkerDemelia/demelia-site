import { getArchive } from "@/lib/archive"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { ArchiveList } from "@/components/site/archive-list"
import { EmailSignup } from "@/components/site/email-signup"
import { PageHeader } from "@/components/site/page-header"

export const metadata = { title: "Archive — Parker Demelia" }

// YouTube and the podcast feed are fetched — refresh hourly. Writing comes from the database.
export const revalidate = 3600

export default async function ArchivePage() {
  const items = await getArchive()

  return (
    <div className="site min-h-screen font-sans text-sm leading-[1.55]">
      <Header />

      <main className="mx-auto max-w-[1120px] px-4 pb-16 pt-6 sm:px-10">
        <PageHeader label="Archive" title="Everything, newest first">
          Writing, videos, episodes and projects.
        </PageHeader>

        <div className="max-w-[760px]">
          <ArchiveList items={items} />

          <div className="mt-10 rounded-xl border border-line bg-wash p-6">
            <EmailSignup className="max-w-none" />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
