import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  Timestamp,
  type Unsubscribe
} from 'firebase/firestore'
import type { User } from 'firebase/auth'
import { db } from '@/firebase'
import type { Profile, ProfileStats } from '@/types/profile'
import { statsEqual } from '@/services/profile'

const PROFILES = 'profiles'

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

  /** Reads any profile; resolves null when it is missing or private. */
  async function fetchProfile(profileUid: string): Promise<Profile | null> {
    try {
      const snap = await getDoc(doc(db, PROFILES, profileUid))
      return snap.exists() ? (snap.data() as Profile) : null
    } catch (err) {
      // permission-denied: the profile exists but is not public
      console.warn('Profile not readable', err)
      return null
    }
  }

  return { profile, loading, loadProfile, clearProfile, updateProfile, syncStats, fetchProfile }
})
