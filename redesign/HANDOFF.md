# parkerdemelia.com redesign: build brief

Rebuild parkerdemelia.com to match the design in `design/`. Work on a new branch, `redesign/white-theme`. Don't touch `main`; open a PR when it's ready.

Design canvas (for reference): https://claude.ai/artifact/FFAXwbYe2Qs4EXnFDKUF9D

## What's in this folder

- `design/Home.dc.html`, `Work.dc.html`, `Archive.dc.html`: the three pages. They're HTML with inline styles plus a small `<script>` class holding the interactive logic. Treat them as the visual spec: copy spacing, sizes, colors and copy exactly, but rebuild them as real components.
- `design/Mark.dc.html`: the hand-drawn "pd." logo component.
- `assets/`: the images and logo. The design files reference images by blob URL; this table maps each one to its file:

| In the design | File |
|---|---|
| `/_blob/00360e16a1921cccff6da7500855fce5` | `assets/hero-backyard.jpg` (homepage hero) |
| `/_blob/6029239a34e84c4ca4053fed7f52487f` | `assets/avatar-laptop-wide.jpg` (About card photo) |
| `/_blob/571b29baa89b24e71b1ee65eef9593f7` | `assets/photographer.jpg` (Freelance "Hire me" card) |
| Mark component | `assets/pd-mark.svg` (black, gold dot); `pd-mark-white.svg` |

## Look

- White background, black text (#0a0a0a), greys #525252 / #737373 / #a3a3a3, borders #e5e5e5.
- Font: Geist (sans).
- Signature style: small uppercase titles with wide letter-spacing (0.3em), used for section titles, the name in the header and the footer.
- One accent: gold #C7861A, used sparingly (the dot in the pd. mark, the active-section dot).
- Clean shadcn feel: 12px-radius cards, 1px borders, black buttons. Use shadcn/ui components where they fit.
- Keep it understated. No taglines or marketing headlines on sections.

## Pages

**Home**, top to bottom:
1. Header: pd. mark + PARKER DEMELIA, nav: Work · Archive.
2. Hero: the full-width landscape photo in a rounded frame, with PARKER in white spaced letters and "Writer · Developer · Wanderer" over a bottom fade.
3. Sticky side index, left: About, Backpacking, Freelance, Podcast, JOURNE, Writing. The section in view is bold with a gold dot (scroll-spy). On phones it becomes a horizontal scrolling row pinned at the top.
4. Sections, in order:
   - **About**: round photo + blurb.
   - **Backpacking 2026**: stats, photo grid with location tags, trip posts.
   - **Freelance**: 3 client cards + "Hire me" card with the photographer photo, linking to `/work`.
   - **Podcast**: latest-episode player + 2 more, linking to audio.parkerdemelia.com.
   - **JOURNE**: build progress, expenses, video + photos.
   - **Writing**: latest 4 posts + email signup.
5. ISO note: "creative writers, artists, travelers, side-questers, and anyone with a good story to swap. Say hi" (mailto parker.demelia@gmail.com).
6. Footer: Work / Archive / Podcast links; socials Instagram, YouTube, TikTok.

**Work** (`/work`): six project cards (Hotel Terra Maya, 3 Hermanos, Kathy's Diner, Gemelli Films, JuegaEspanol!, Minot Country Store), a "What I do" row (Websites, Upkeep, Photo + video), and a contact form (name, email, project) that sends via Resend. No prices anywhere.

**Archive** (`/archive`): everything newest first with filter pills (All, Essays, Videos, Podcast, JOURNE) and counts, then an email signup.

## Content sources

- **Essays**: Substack RSS, https://demelia.substack.com/feed
- **Videos**: YouTube channel feed (RSS or Data API).
- **Podcast episodes**: list from the audio site's Vercel Blob store (`episodes/` prefix), same as audio.parkerdemelia.com.
- **About, Work projects, JOURNE to-dos, site-only posts**: markdown in the repo's `/content`, which Parker edits from his Obsidian vault. Use frontmatter, e.g. a project has `name, location, url, tags, image`. Keep the existing JOURNE-note → build-page sync.
- **Van expenses**: from his expense tracker (leave a typed stub if it isn't connected yet).
- **Email signup**: Resend contacts (same approach as the audio site).

## Open items for Parker

- Real URLs for Instagram, YouTube, TikTok.
- About blurb (starts "Software engineer, content creator and professional side-quester.").
- Client write-ups and screenshots for the Work page.
- Trip and van photos.
