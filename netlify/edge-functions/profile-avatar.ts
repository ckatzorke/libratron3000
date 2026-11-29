// Serves a public profile's avatar as a real image URL. The avatar is stored
// as a data URL in Firestore, which link-preview crawlers can't load.
import { fetchPublicProfile, handleFromPath } from '../lib/profile.ts'

export default async (request: Request) => {
  const handle = handleFromPath(new URL(request.url).pathname)
  const profile = handle ? await fetchPublicProfile(handle) : null

  const m = profile?.avatar?.match(/^data:(image\/[a-z+]+);base64,(.+)$/)
  if (m) {
    const bytes = Uint8Array.from(atob(m[2]), c => c.charCodeAt(0))
    return new Response(bytes, {
      headers: {
        'content-type': m[1],
        // URLs carry a ?v=<hash> of the avatar, so they can be cached long.
        'cache-control': 'public, max-age=86400'
      }
    })
  }
  if (profile?.photoURL) return Response.redirect(profile.photoURL, 302)
  return new Response('Not found', { status: 404 })
}

export const config = { path: '/u/*/avatar.jpg' }
