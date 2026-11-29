import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  setDoc,
  Timestamp,
  type Unsubscribe
} from 'firebase/firestore'
import type { User } from 'firebase/auth'
import { db } from '@/firebase'
import type { Profile, ProfileStats } from '@/types/profile'
import { USERNAME_PATTERN } from '@/types/profile'
import { normalizeUsername, statsEqual } from '@/services/profile'

const PROFILES = 'profiles'
/** usernames/{name} -> { uid }: one doc per claimed name guarantees uniqueness. */
const USERNAMES = 'usernames'

export class UsernameTakenError extends Error {
  constructor(name: string) {
    super(`Username "${name}" is already taken`)
    this.name = 'UsernameTakenError'
  }
}

export const useProfileStore = defineStore('profile', () => {
  /** The signed-in user's own profile. */
  const profile = ref<Profile | null>(null)
  const loading = ref(false)

  let uid = ''
  let unsubscribe: Unsubscribe | null = null

  function loadProfile(user: User) {
    clearProfile()
    uid = user.uid
    loading.value = true
    const profileRef = doc(db, PROFILES, uid)
    unsubscribe = onSnapshot(profileRef, async (snap) => {
      if (!snap.exists()) {
        // First visit: create the profile from the Google account.
        const created = user.metadata.creationTime
          ? new Date(user.metadata.creationTime)
          : new Date()
        const initial: Profile = {
          displayName: user.displayName ?? 'Anonymous gamer',
          photoURL: user.photoURL ?? null,
          memberSince: Timestamp.fromDate(created),
          public: false
        }
        try {
          await setDoc(profileRef, initial)
        } catch (err) {
          console.error('Failed to create profile', err)
          loading.value = false
        }
        return
      }
      profile.value = snap.data() as Profile
      loading.value = false
    }, (err) => {
      console.error('Failed to load profile', err)
      loading.value = false
    })
  }

  function clearProfile() {
    if (unsubscribe) {
      unsubscribe()
      unsubscribe = null
    }
    uid = ''
    profile.value = null
  }

  async function updateProfile(values: Partial<Profile>): Promise<void> {
    if (!uid) throw new Error('No authenticated user')
    await setDoc(doc(db, PROFILES, uid), values, { merge: true })
  }

  /** Writes the collection snapshot only when it actually changed. */
  async function syncStats(stats: ProfileStats): Promise<void> {
    if (!uid || !profile.value || statsEqual(profile.value.stats, stats)) return
    await updateProfile({ stats })
  }

  /** True when nobody else has claimed the name. */
  async function isUsernameAvailable(name: string): Promise<boolean> {
    const snap = await getDoc(doc(db, USERNAMES, normalizeUsername(name)))
    return !snap.exists() || snap.data().uid === uid
  }

  /**
   * Claims a new username (or releases the current one when empty) and stores
   * it on the profile, atomically. Throws UsernameTakenError on a conflict.
   */
  async function setUsername(name: string): Promise<void> {
    if (!uid) throw new Error('No authenticated user')
    const next = normalizeUsername(name)
    if (next && !USERNAME_PATTERN.test(next)) throw new Error(`Invalid username "${next}"`)
    const current = profile.value?.username ?? ''
    if (next === current) return

    await runTransaction(db, async (tx) => {
      if (next) {
        const nextRef = doc(db, USERNAMES, next)
        const snap = await tx.get(nextRef)
        if (snap.exists() && snap.data().uid !== uid) throw new UsernameTakenError(next)
        tx.set(nextRef, { uid })
      }
      if (current) tx.delete(doc(db, USERNAMES, current))
      tx.set(doc(db, PROFILES, uid), { username: next || null }, { merge: true })
    })
  }

  /** Resolves a /u/:handle (custom username or uid) to a uid. */
  async function resolveHandle(handle: string): Promise<string> {
    const name = normalizeUsername(handle)
    if (!USERNAME_PATTERN.test(name)) return handle
    try {
      const snap = await getDoc(doc(db, USERNAMES, name))
      return snap.exists() ? (snap.data().uid as string) : handle
    } catch {
      return handle
    }
  }

  /** Reads any profile by username or uid; resolves null when missing or private. */
  async function fetchProfile(handle: string): Promise<Profile | null> {
    try {
      const profileUid = await resolveHandle(handle)
      const snap = await getDoc(doc(db, PROFILES, profileUid))
      return snap.exists() ? (snap.data() as Profile) : null
    } catch (err) {
      // permission-denied: the profile exists but is not public
      console.warn('Profile not readable', err)
      return null
    }
  }

  return {
    profile, loading, loadProfile, clearProfile, updateProfile, syncStats,
    isUsernameAvailable, setUsername, fetchProfile
  }
})
