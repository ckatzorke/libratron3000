// Shared helpers for the profile edge functions. Runs on Deno (Netlify Edge),
// so no npm imports: Firestore is read through its REST API, which applies the
// same security rules as an unauthenticated web client (public profiles only).

declare const Netlify: { env: { get(name: string): string | undefined } }

/** Same rule as USERNAME_PATTERN in src/types/profile.ts */
const USERNAME_PATTERN = /^[a-z0-9][a-z0-9_-]{2,19}$/

export interface PublicProfile {
  uid: string
  handle: string
  displayName: string
  /** Custom profile name (see usernames/{name}), if the user picked one. */
  username?: string
  avatar?: string
  photoURL?: string
  bio?: string
  totalGames?: number
}

type FirestoreValue = {
  stringValue?: string
  integerValue?: string
  booleanValue?: boolean
  mapValue?: { fields?: Record<string, FirestoreValue> }
}

function firestoreDocUrl(path: string): string {
  const project = Netlify.env.get('VITE_FIREBASE_PROJECT_ID') ?? 'piletron3000'
  const key = Netlify.env.get('VITE_FIREBASE_API_KEY')
  const base = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/${path}`
  return key ? `${base}?key=${encodeURIComponent(key)}` : base
}

async function getDoc(path: string): Promise<Record<string, FirestoreValue> | null> {
  const res = await fetch(firestoreDocUrl(path))
  if (!res.ok) return null // 404 missing, 403 private
  const body = await res.json() as { fields?: Record<string, FirestoreValue> }
  return body.fields ?? {}
}

/** Resolves /u/:handle (custom username or uid) to a public profile, or null. */
export async function fetchPublicProfile(handle: string): Promise<PublicProfile | null> {
  try {
    let uid = handle
    const name = handle.toLowerCase()
    if (USERNAME_PATTERN.test(name)) {
      const mapping = await getDoc(`usernames/${encodeURIComponent(name)}`)
      const mapped = mapping?.uid?.stringValue
      if (mapped) uid = mapped
    }
    const f = await getDoc(`profiles/${encodeURIComponent(uid)}`)
    if (!f || f.public?.booleanValue !== true) return null
    const total = f.stats?.mapValue?.fields?.totalGames?.integerValue
    return {
      uid,
      handle,
      displayName: f.displayName?.stringValue || 'A gamer',
      username: f.username?.stringValue || undefined,
      avatar: f.avatar?.stringValue || undefined,
      photoURL: f.photoURL?.stringValue || undefined,
      bio: f.bio?.stringValue || undefined,
      totalGames: total !== undefined ? Number(total) : undefined
    }
  } catch (err) {
    console.error('Profile lookup failed', err)
    return null
  }
}

/** Extracts the handle from /u/:handle[/...] */
export function handleFromPath(pathname: string): string | null {
  const m = pathname.match(/^\/u\/([^/]+)/)
  return m ? decodeURIComponent(m[1]) : null
}

/** Short stable hash, used to bust preview caches when the avatar changes. */
export function hash(s: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(36)
}
