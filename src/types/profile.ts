import type { Timestamp } from 'firebase/firestore'

export interface CountEntry {
  name: string
  count: number
}

/**
 * Snapshot of the collection stored on the profile document, so visitors of a
 * shared profile can see the summary without read access to the collection.
 */
export interface ProfileStats {
  totalGames: number
  completed: number
  hundredPercent: number
  favorites: number
  digital: number
  physical: number
  platforms: CountEntry[]
  genres: CountEntry[]
}

/** Denormalized copy of a collection game, readable by profile visitors. */
export interface FavoriteGame {
  id: string
  title: string
  cover?: string
  platform?: string
}

export interface Profile {
  displayName: string
  /** Custom, unique handle used in the share link (/u/<username>). */
  username?: string | null
  /** Custom profile picture as a resized JPEG data URL. */
  avatar?: string | null
  /** Google account picture, used when no custom avatar is set. */
  photoURL?: string | null
  bio?: string
  memberSince?: Timestamp
  /** null/undefined = derive from the most used value in the collection. */
  favoritePlatform?: string | null
  favoriteGenre?: string | null
  favoriteGames?: FavoriteGame[]
  psnId?: string
  xboxGamertag?: string
  steamId?: string
  public?: boolean
  stats?: ProfileStats
}

export const MAX_FAVORITE_GAMES = 5
export const MAX_BIO_LENGTH = 500

/** Lowercase letters, digits, "-" and "_"; 3-20 chars, starting with a letter or digit. */
export const USERNAME_PATTERN = /^[a-z0-9][a-z0-9_-]{2,19}$/
