import type { Game } from '@/types/game'
import type { CountEntry, ProfileStats } from '@/types/profile'

const MAX_GENRES = 10

function countBy(values: string[]): CountEntry[] {
  const counts: Record<string, number> = {}
  for (const v of values) {
    if (v) counts[v] = (counts[v] ?? 0) + 1
  }
  return Object.entries(counts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}

export function computeProfileStats(games: Game[]): ProfileStats {
  const digital = games.filter(g => g.digital).length
  return {
    totalGames: games.length,
    completed: games.filter(g => g.completed).length,
    hundredPercent: games.filter(g => g.hundredpercent).length,
    favorites: games.filter(g => g.favorite).length,
    digital,
    physical: games.length - digital,
    platforms: countBy(games.map(g => g.platform ?? '')),
    genres: countBy(games.flatMap(g => g.genres ?? [])).slice(0, MAX_GENRES)
  }
}

export function statsEqual(a: ProfileStats | undefined, b: ProfileStats): boolean {
  return !!a && JSON.stringify(a) === JSON.stringify(b)
}

export function psnProfileUrl(id: string): string {
  return `https://profile.playstation.com/${encodeURIComponent(id)}`
}

export function xboxProfileUrl(gamertag: string): string {
  return `https://www.xbox.com/play/user/${encodeURIComponent(gamertag)}`
}

/** Accepts a 64-bit SteamID, a custom (vanity) URL name or a pasted profile URL. */
export function steamProfileUrl(id: string): string {
  const trimmed = id.trim()
  if (/^https?:\/\/steamcommunity\.com\//i.test(trimmed)) return trimmed
  if (/^\d{17}$/.test(trimmed)) return `https://steamcommunity.com/profiles/${trimmed}`
  return `https://steamcommunity.com/id/${encodeURIComponent(trimmed)}`
}

/** Share link; uses the custom username when one is set, the uid otherwise. */
export function publicProfileUrl(handle: string): string {
  return `${window.location.origin}/u/${encodeURIComponent(handle)}`
}

export function normalizeUsername(name: string): string {
  return name.trim().toLowerCase()
}

/**
 * Center-crops and downsizes an image file to a square JPEG data URL, small
 * enough (~20-60 KB) to live inside a Firestore document.
 */
export function resizeImageToDataUrl(file: File, size = 256, quality = 0.85): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      const side = Math.min(img.naturalWidth, img.naturalHeight)
      const sx = (img.naturalWidth - side) / 2
      const sy = (img.naturalHeight - side) / 2
      const canvas = document.createElement('canvas')
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        reject(new Error('Canvas not supported'))
        return
      }
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, size, size)
      ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size)
      resolve(canvas.toDataURL('image/jpeg', quality))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not read image'))
    }
    img.src = url
  })
}
