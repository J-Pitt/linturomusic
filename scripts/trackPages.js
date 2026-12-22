import { existsSync } from 'node:fs'
import { tracks, trackPath, trackUrl } from '../src/lib/tracks.js'

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

// Link-preview crawlers don't run React. Give each public link its own HTML
// entry point, reusing the production bundle and asset URLs emitted by Vite.
export function trackPages() {
  return {
    name: 'track-pages',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const template = bundle['index.html'].source
      const slugs = new Set()
      const ids = new Set()
      for (const track of tracks) {
        const { slug, id } = track
        if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slugs.has(slug) || ids.has(id)) {
          this.error(`Invalid or duplicate track: ${id} / ${slug}`)
        }
        slugs.add(slug)
        ids.add(id)
        for (const extension of ['jpg', 'webp']) {
          if (!existsSync(`public/tracks/${slug}.${extension}`)) this.error(`Missing ${extension} for ${slug}`)
        }
        const title = `${escapeHtml(track.title)} — Linturo`
        const description = `Listen to ${escapeHtml(track.title)} by Linturo.`
        const image = `https://linturomusic.com/tracks/${slug}.jpg`
        const url = trackUrl(track)
        const head = `<title>${title}</title>
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="music.song" />
    <meta property="og:site_name" content="Linturo Music" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:alt" content="${title}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${image}" />`
        this.emitFile({
          type: 'asset',
          fileName: `${trackPath(track).slice(1)}index.html`,
          source: template
            .replace(/<title>.*?<\/title>/, () => head)
            .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${description}" />`),
        })
      }
    },
  }
}
