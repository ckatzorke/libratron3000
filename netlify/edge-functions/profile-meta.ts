// Injects Open Graph / Twitter tags into the SPA's index.html for shared
// profile links, so link previews (Discord, Slack, WhatsApp, …) show the
// user's avatar and name. Crawlers don't run JS, so this must happen here.
import { fetchPublicProfile, handleFromPath, hash } from '../lib/profile.ts'

const SITE_NAME = 'Libratron 3000+'

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]!))
}

function truncate(s: string, max: number): string {
  const flat = s.replace(/\s+/g, ' ').trim()
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat
}

export default async (request: Request, context: { next: () => Promise<Response> }) => {
  const response = await context.next()
  if (!response.headers.get('content-type')?.includes('text/html')) return response

  const url = new URL(request.url)
  const handle = handleFromPath(url.pathname)
  const profile = handle ? await fetchPublicProfile(handle) : null
  if (!profile) return response

  const title = `${profile.username || profile.displayName}'s Libratron3000 profile`
  const description = profile.bio
    ? truncate(profile.bio, 200)
    : profile.totalGames !== undefined
      ? `${profile.totalGames} games in the collection`
      : `Game collection on ${SITE_NAME}`

  let image = ''
  if (profile.avatar) {
    image = `${url.origin}/u/${encodeURIComponent(profile.handle)}/avatar.jpg?v=${hash(profile.avatar)}`
  } else if (profile.photoURL) {
    image = profile.photoURL
  }

  const tags = [
    ['og:type', 'profile'],
    ['og:site_name', SITE_NAME],
    ['og:title', title],
    ['og:description', description],
    ['og:url', `${url.origin}${url.pathname}`],
    ...(image ? [['og:image', image], ['og:image:width', '256'], ['og:image:height', '256'], ['og:image:alt', profile.displayName]] : [])
  ].map(([p, c]) => `<meta property="${p}" content="${escapeHtml(c)}" />`)

  tags.push(
    `<meta name="twitter:card" content="summary" />`,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
    ...(image ? [`<meta name="twitter:image" content="${escapeHtml(image)}" />`] : []),
    `<meta name="description" content="${escapeHtml(description)}" />`
  )

  const html = (await response.text())
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`)
    .replace('</head>', `    ${tags.join('\n    ')}\n  </head>`)

  const headers = new Headers(response.headers)
  headers.delete('content-length')
  headers.set('cache-control', 'public, max-age=0, must-revalidate')
  return new Response(html, { status: response.status, headers })
}

export const config = {
  path: '/u/*',
  excludedPath: '/u/*/avatar.jpg'
}
