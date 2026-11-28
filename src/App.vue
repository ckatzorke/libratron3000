<template>
  <v-app>
    <AppNavigation v-if="authStore.loggedIn" />
    <v-main>
      <router-view />
    </v-main>
    <AddGameFab v-if="authStore.loggedIn" />
    <AppNotification />
  </v-app>
</template>

<script setup lang="ts">
import { onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useCollectionStore, setCurrentUid } from '@/stores/collection'
import { useProfileStore } from '@/stores/profile'
import { computeProfileStats } from '@/services/profile'
import AppNavigation from '@/components/AppNavigation.vue'
import AddGameFab from '@/components/AddGameFab.vue'
import AppNotification from '@/components/AppNotification.vue'

const router = useRouter()
const authStore = useAuthStore()
const collectionStore = useCollectionStore()
const profileStore = useProfileStore()

onMounted(() => {
  authStore.bootstrapAuth(
    () => {
      const user = authStore.user!
      setCurrentUid(user.uid)
      collectionStore.loadCollection(user.uid)
      profileStore.loadProfile(user)
      if (router.currentRoute.value.path === '/') {
        router.push('/dashboard')
      }
    },
    () => {
      collectionStore.clearCollection()
      profileStore.clearProfile()
      // Shared profiles stay viewable without signing in.
      if (router.currentRoute.value.meta.requiresAuth) {
        router.push('/')
      }
    }
  )
})

// Keep the profile's collection snapshot (shown to visitors) up to date.
let syncTimer: ReturnType<typeof setTimeout> | undefined
watch(
  () => [collectionStore.games, collectionStore.loading, profileStore.profile] as const,
  ([games, loading, profile]) => {
    clearTimeout(syncTimer)
    if (loading || !profile) return
    syncTimer = setTimeout(() => {
      profileStore.syncStats(computeProfileStats(games)).catch(err =>
        console.error('Failed to sync profile stats', err)
      )
    }, 2000)
  }
)
</script>
