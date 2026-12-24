/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // /explore was folded into the home page; /juegaespanol is now a case study under /work; /build is part of /journe
  async redirects() {
    return [
      { source: "/explore", destination: "/", permanent: true },
      { source: "/juegaespanol", destination: "/work/juegaespanol", permanent: true },
      // the build recap now lives on /journe
      { source: "/build", destination: "/journe#build", permanent: false },
      // retired with their content files (Dec 2026)
      { source: "/bio", destination: "/", permanent: false },
      { source: "/esp", destination: "/", permanent: false },
      { source: "/antigua", destination: "/work", permanent: false },
      // the Substack-fed blog became the journal (Dec 2026); /journal/<slug> forwards fiction to /shelf/<slug>
      { source: "/blog", destination: "/journal", permanent: true },
      { source: "/blog/a-foot-in-the-door", destination: "/shelf/a-foot-in-the-door", permanent: true },
      { source: "/blog/:slug", destination: "/journal/:slug", permanent: true },
      // fiction is part of the journal list now (Dec 2026); stories stay at /shelf/<slug>
      { source: "/shelf", destination: "/journal", permanent: false },
      // /media was retired (Dec 2026): videos and episodes are listed on /archive, the podcast's own page is /audio
      { source: "/media", destination: "/archive", permanent: false },
      // episodes are uploaded in /admin/episodes now (Dec 2026)
      { source: "/audio/upload", destination: "https://www.parkerdemelia.com/admin/episodes", permanent: false },
      { source: "/upload", has: [{ type: "host", value: "audio.parkerdemelia.com" }], destination: "https://www.parkerdemelia.com/admin/episodes", permanent: false },
    ]
  },
  // audio.parkerdemelia.com serves /audio (add the domain to this Vercel project to turn it on)
  async rewrites() {
    const host = [{ type: "host", value: "audio.parkerdemelia.com" }]
    return {
      beforeFiles: [
        { source: "/", has: host, destination: "/audio" },
        { source: "/feed.xml", has: host, destination: "/audio/feed.xml" },
      ],
    }
  },
  experimental: {
    // vault media is read from content/ at runtime by app/vault/[...path]/route.ts
    outputFileTracingIncludes: {
      "/vault/[...path]": ["./content/**/*.{jpg,jpeg,png,gif,webp,avif,svg,mp4,m4v,mov,webm}"],
    },
  },
}

export default nextConfig