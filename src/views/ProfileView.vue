<template>
  <v-container class="py-6 profile-page">
    <v-row v-if="loading" justify="center" class="mt-12">
      <v-progress-circular indeterminate color="primary" size="64" />
    </v-row>

    <!-- Missing or private profile -->
    <v-row v-else-if="!profile" justify="center" class="mt-12">
      <v-col cols="12" sm="8" md="6" class="text-center">
        <v-icon icon="mdi-account-lock" size="64" color="medium-emphasis" class="mb-4" />
        <div class="text-h6 font-weight-light mb-2">This profile isn't available</div>
        <div class="text-body-2 text-medium-emphasis mb-6">
          It doesn't exist, or its owner hasn't made it public.
        </div>
        <v-btn color="primary" variant="tonal" to="/">Go to Libratron 3000+</v-btn>
      </v-col>
    </v-row>

    <template v-else>
      <!-- Hero -->
      <v-card rounded="xl" elevation="1" class="mb-6 overflow-hidden">
        <div class="hero-band" />
        <v-card-text class="pt-0 px-6 pb-6">
          <div class="d-flex flex-column flex-sm-row align-center align-sm-end ga-4 hero-head">
            <div class="avatar-wrap">
              <v-avatar size="128" class="avatar" color="surface">
                <v-img v-if="avatarSrc" :src="avatarSrc" cover />
                <span v-else class="text-h3 font-weight-light">{{ initials }}</span>
              </v-avatar>
              <v-btn
                v-if="isOwner"
                icon="mdi-camera"
                size="small"
                color="primary"
                class="avatar-btn"
                :loading="uploading"
                aria-label="Upload profile picture"
                @click="fileInput?.click()"
              />
              <input
                ref="fileInput"
                type="file"
                accept="image/*"
                class="d-none"
                @change="onAvatarSelected"
              >
            </div>

            <div class="flex-grow-1 text-center text-sm-left">
              <div class="text-h5 font-weight-medium">{{ profile.displayName }}</div>
              <div v-if="profile.username" class="text-body-2 text-medium-emphasis">
                @{{ profile.username }}
              </div>
              <div v-if="memberSince" class="text-body-2 text-medium-emphasis">
                <v-icon icon="mdi-calendar-star" size="small" class="mr-1" />
                Member since {{ memberSince }}
              </div>
            </div>

            <div v-if="isOwner" class="d-flex flex-wrap align-center justify-center ga-2">
              <v-switch
                :model-value="!!profile.public"
                color="secondary"
                density="compact"
                hide-details
                inset
                :label="profile.public ? 'Public' : 'Private'"
                class="mr-2"
                @update:model-value="setPublic(!!$event)"
              />
              <span>
                <v-btn
                  variant="tonal"
                  color="primary"
                  prepend-icon="mdi-share-variant"
                  :disabled="!profile.public"
                  @click="share"
                >
                  Share
                </v-btn>
                <v-tooltip v-if="!profile.public" activator="parent" location="bottom">
                  Make your profile public to share it
                </v-tooltip>
              </span>
              <v-btn variant="flat" color="primary" prepend-icon="mdi-pencil" @click="editOpen = true">
                Edit
              </v-btn>
            </div>
          </div>

          <div
            v-if="profile.bio"
            class="text-body-1 mt-5 bio"
          >{{ profile.bio }}</div>
          <div
            v-else-if="isOwner"
            class="text-body-2 text-medium-emphasis mt-5 font-italic"
          >
            No bio yet — click Edit to tell others about yourself.
          </div>

          <div v-if="gamerLinks.length" class="d-flex flex-wrap ga-2 mt-4">
            <v-chip
              v-for="link in gamerLinks"
              :key="link.label"
              :href="link.url"
              target="_blank"
              rel="noopener noreferrer"
              :prepend-icon="link.icon"
              append-icon="mdi-open-in-new"
              variant="tonal"
              :color="link.color"
            >
              {{ link.id }}
            </v-chip>
          </div>
        </v-card-text>
      </v-card>

      <!-- Collection summary -->
      <div class="text-subtitle-1 font-weight-medium mb-2">Collection</div>
      <v-row class="mb-4">
        <v-col v-for="s in summary" :key="s.label" cols="6" sm="4" md="2">
          <v-card rounded="lg" variant="tonal" :color="s.color" class="h-100">
            <v-card-text class="text-center pa-4">
              <div class="text-h5 font-weight-bold">{{ s.value }}</div>
              <div class="text-caption text-medium-emphasis mt-1">{{ s.label }}</div>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>

      <!-- Favourite platform & genre -->
      <v-row class="mb-4">
        <v-col cols="12" sm="6">
          <v-card rounded="lg" elevation="1" class="h-100">
            <v-card-text class="d-flex align-center ga-4 pa-5">
              <v-avatar size="56" rounded="lg" color="primary" variant="tonal">
                <v-img v-if="favoritePlatformIcon" :src="favoritePlatformIcon" />
                <v-icon v-else icon="mdi-controller" size="32" />
              </v-avatar>
              <div>
                <div class="text-caption text-medium-emphasis">Favourite platform</div>
                <div class="text-h6">{{ favoritePlatform || '—' }}</div>
              </div>
            </v-card-text>
          </v-card>
        </v-col>
        <v-col cols="12" sm="6">
          <v-card rounded="lg" elevation="1" class="h-100">
            <v-card-text class="d-flex align-center ga-4 pa-5">
              <v-avatar size="56" rounded="lg" color="secondary" variant="tonal">
                <v-icon icon="mdi-tag-heart" size="32" />
              </v-avatar>
              <div>
                <div class="text-caption text-medium-emphasis">Favourite genre</div>
                <div class="text-h6">{{ favoriteGenre || '—' }}</div>
              </div>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>

      <!-- All-time favourites -->
      <v-row class="mb-2" align="center">
        <v-col>
          <div class="text-subtitle-1 font-weight-medium">All-time favourites</div>
          <div v-if="isOwner && orderedFavorites.length > 1" class="text-caption text-medium-emphasis">
            Drag to reorder
          </div>
        </v-col>
        <v-col v-if="isOwner" cols="auto">
          <v-btn variant="text" size="small" prepend-icon="mdi-pencil" @click="favoritesOpen = true">
            Choose
          </v-btn>
        </v-col>
      </v-row>
      <VueDraggable
        v-if="orderedFavorites.length"
        v-model="orderedFavorites"
        :disabled="!isOwner"
        :animation="150"
        ghost-class="fav-ghost"
        class="v-row mb-6"
        @end="saveOrder"
      >
        <v-col
          v-for="game in orderedFavorites"
          :key="game.id"
          cols="4"
          sm="2"
          class="pa-2"
          :class="{ 'fav-draggable': isOwner }"
        >
          <v-card
            rounded="md"
            elevation="2"
            class="fav-cover"
            :to="isOwner ? `/game/${game.id}` : undefined"
          >
            <v-img :src="coverBig(game.cover)" aspect-ratio="0.75" cover>
              <template #error><v-img src="/assets/dummy.png" aspect-ratio="0.75" cover /></template>
            </v-img>
          </v-card>
          <div class="text-caption mt-1 text-truncate" :title="game.title">{{ game.title }}</div>
        </v-col>
      </VueDraggable>
      <v-row v-else class="mb-6">
        <v-col>
          <div class="text-body-2 text-medium-emphasis">
            {{ isOwner ? 'Pick your top 5 games of all time.' : 'No favourites picked yet.' }}
          </div>
        </v-col>
      </v-row>

      <!-- Distributions -->
      <v-row>
        <v-col cols="12" md="6">
          <v-card rounded="lg" elevation="1" class="h-100">
            <v-card-title class="text-subtitle-1 pt-4 px-5">Platforms</v-card-title>
            <v-card-text class="px-5">
              <DistributionBars :entries="platformBars" :total="stats.totalGames" color="primary" />
            </v-card-text>
          </v-card>
        </v-col>
        <v-col cols="12" md="6">
          <v-card rounded="lg" elevation="1" class="h-100">
            <v-card-title class="text-subtitle-1 pt-4 px-5">Top genres</v-card-title>
            <v-card-text class="px-5">
              <DistributionBars :entries="stats.genres.slice(0, 8)" :total="stats.totalGames" color="secondary" />
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>

      <div v-if="!authStore.loggedIn" class="text-center text-caption text-medium-emphasis mt-10">
        Powered by <router-link to="/">Libratron 3000+</router-link>
      </div>
    </template>

    <template v-if="isOwner && profile">
      <ProfileEditDialog
        ref="editDialog"
        v-model="editOpen"
        :profile="profile"
        :top-platform="stats.platforms[0]?.name"
        :top-genre="stats.genres[0]?.name"
        :collection-platforms="collectionStore.availablePlatforms"
        :collection-genres="collectionStore.availableGenres"
        @save="saveProfile"
      />
      <FavoriteGamesDialog
        v-model="favoritesOpen"
        :games="collectionStore.games"
        :current="favoriteGames"
        @save="saveFavorites"
      />
    </template>
  </v-container>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { format } from 'date-fns'
import { useAuthStore } from '@/stores/auth'
import { useCollectionStore } from '@/stores/collection'
import { useProfileStore, UsernameTakenError } from '@/stores/profile'
import { useNotificationStore } from '@/stores/notification'
import type { FavoriteGame, Profile, ProfileStats } from '@/types/profile'
import {
  computeProfileStats,
  psnProfileUrl,
  publicProfileUrl,
  resizeImageToDataUrl,
  steamProfileUrl,
  xboxProfileUrl
} from '@/services/profile'
import { coverBig } from '@/services/igdb'
import { getIcon } from '@/services/platforms'
import DistributionBars from '@/components/profile/DistributionBars.vue'
import ProfileEditDialog from '@/components/profile/ProfileEditDialog.vue'
import FavoriteGamesDialog from '@/components/profile/FavoriteGamesDialog.vue'
import { VueDraggable } from 'vue-draggable-plus'

const route = useRoute()
const authStore = useAuthStore()
const collectionStore = useCollectionStore()
const profileStore = useProfileStore()
const notify = useNotificationStore().notify

/** /profile is the signed-in user's editable page; /u/:uid is the shared, read-only view. */
const isOwner = computed(() => route.path === '/profile')

// --- Shared (visitor) profile ---
const visitedProfile = ref<Profile | null>(null)
const visitedLoading = ref(false)

watch(
  () => route.params.uid,
  async (uid) => {
    if (isOwner.value || typeof uid !== 'string') return
    visitedLoading.value = true
    visitedProfile.value = await profileStore.fetchProfile(uid)
    visitedLoading.value = false
  },
  { immediate: true }
)

const profile = computed<Profile | null>(() =>
  isOwner.value ? profileStore.profile : visitedProfile.value
)

const DEFAULT_TITLE = document.title
watch(() => profile.value?.displayName, (name) => {
  document.title = name ? `${name}'s Libratron3000 profile` : DEFAULT_TITLE
}, { immediate: true })
onBeforeUnmount(() => { document.title = DEFAULT_TITLE })

const loading = computed(() =>
  isOwner.value
    ? profileStore.loading || collectionStore.loading
    : visitedLoading.value
)

const EMPTY_STATS: ProfileStats = {
  totalGames: 0, completed: 0, hundredPercent: 0, favorites: 0,
  digital: 0, physical: 0, platforms: [], genres: []
}

// The owner always sees live numbers; visitors see the synced snapshot.
const stats = computed<ProfileStats>(() =>
  isOwner.value
    ? computeProfileStats(collectionStore.games)
    : profile.value?.stats ?? EMPTY_STATS
)

// --- Header ---
const avatarSrc = computed(() => profile.value?.avatar || profile.value?.photoURL || '')

const initials = computed(() =>
  (profile.value?.displayName ?? '?')
    .split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join('')
)

const memberSince = computed(() => {
  const ts = profile.value?.memberSince
  return ts ? format(ts.toDate(), 'MMMM yyyy') : ''
})

const gamerLinks = computed(() => {
  const p = profile.value
  if (!p) return []
  const links = []
  if (p.psnId) links.push({ label: 'PSN', id: p.psnId, url: psnProfileUrl(p.psnId), icon: 'mdi-sony-playstation', color: 'info' })
  if (p.xboxGamertag) links.push({ label: 'Xbox', id: p.xboxGamertag, url: xboxProfileUrl(p.xboxGamertag), icon: 'mdi-microsoft-xbox', color: 'success' })
  if (p.steamId) links.push({ label: 'Steam', id: steamDisplayId(p.steamId), url: steamProfileUrl(p.steamId), icon: 'mdi-steam', color: 'primary' })
  return links
})

function steamDisplayId(id: string) {
  const m = id.match(/steamcommunity\.com\/(?:id|profiles)\/([^/?#]+)/i)
  return m ? m[1] : id
}

// --- Summary & favourites ---
const summary = computed(() => {
  const s = stats.value
  return [
    { label: 'Games', value: s.totalGames, color: 'primary' },
    { label: 'Completed', value: s.completed, color: 'success' },
    { label: '100%', value: s.hundredPercent, color: 'secondary' },
    { label: 'Favourites', value: s.favorites, color: 'warning' },
    { label: 'Digital', value: s.digital, color: 'info' },
    { label: 'Physical', value: s.physical, color: 'accent' }
  ]
})

const favoritePlatform = computed(() =>
  profile.value?.favoritePlatform || stats.value.platforms[0]?.name || ''
)
const favoriteGenre = computed(() =>
  profile.value?.favoriteGenre || stats.value.genres[0]?.name || ''
)
const favoritePlatformIcon = computed(() => getIcon(favoritePlatform.value))

const favoriteGames = computed<FavoriteGame[]>(() => {
  const favs = profile.value?.favoriteGames ?? []
  if (!isOwner.value) return favs
  // Owner: reflect title/cover edits and drop games removed from the collection.
  const byId = new Map(collectionStore.games.map(g => [g.id, g]))
  return favs.flatMap(f => {
    const g = byId.get(f.id)
    if (!g) return []
    const fav: FavoriteGame = { id: f.id, title: g.title }
    if (g.cover) fav.cover = g.cover
    if (g.platform) fav.platform = g.platform
    return [fav]
  })
})

// Local copy the drag & drop list can reorder before it is saved.
const orderedFavorites = ref<FavoriteGame[]>([])
watch(favoriteGames, (favs) => { orderedFavorites.value = [...favs] }, { immediate: true })

async function saveOrder() {
  const before = favoriteGames.value.map(f => f.id).join()
  if (orderedFavorites.value.map(f => f.id).join() === before) return
  try {
    await profileStore.updateProfile({ favoriteGames: orderedFavorites.value })
  } catch (err) {
    console.error(err)
    orderedFavorites.value = [...favoriteGames.value]
    notify('Could not save the new order')
  }
}

const MAX_PLATFORM_BARS = 8
const platformBars = computed(() => {
  const all = stats.value.platforms
  if (all.length <= MAX_PLATFORM_BARS) return all
  const top = all.slice(0, MAX_PLATFORM_BARS - 1)
  const other = all.slice(MAX_PLATFORM_BARS - 1).reduce((sum, e) => sum + e.count, 0)
  return [...top, { name: 'Other', count: other }]
})

// --- Owner actions ---
const editOpen = ref(false)
const favoritesOpen = ref(false)
const editDialog = ref<InstanceType<typeof ProfileEditDialog> | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)

async function onAvatarSelected(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  if (!file.type.startsWith('image/')) {
    notify('Please choose an image file')
    return
  }
  uploading.value = true
  try {
    const avatar = await resizeImageToDataUrl(file)
    await profileStore.updateProfile({ avatar })
    notify('Profile picture updated')
  } catch (err) {
    console.error(err)
    notify('Could not update profile picture')
  } finally {
    uploading.value = false
  }
}

async function saveProfile({ username, ...values }: Partial<Profile>) {
  try {
    if (username !== undefined) await profileStore.setUsername(username ?? '')
  } catch (err) {
    if (err instanceof UsernameTakenError) {
      editDialog.value?.markUsernameTaken()
      notify('That profile name was just taken — please pick another')
    } else {
      console.error(err)
      editDialog.value?.failed()
      notify('Could not save profile name')
    }
    return
  }
  try {
    await profileStore.updateProfile(values)
    editDialog.value?.done()
    notify('Profile saved')
  } catch (err) {
    console.error(err)
    editDialog.value?.failed()
    notify('Could not save profile')
  }
}

async function saveFavorites(favoriteGames: FavoriteGame[]) {
  try {
    await profileStore.updateProfile({ favoriteGames })
    notify('Favourites saved')
  } catch (err) {
    console.error(err)
    notify('Could not save favourites')
  }
}

async function setPublic(isPublic: boolean) {
  try {
    await profileStore.updateProfile({ public: isPublic })
    notify(isPublic ? 'Your profile is now public' : 'Your profile is now private')
  } catch (err) {
    console.error(err)
    notify('Could not change visibility')
  }
}

async function share() {
  const uid = authStore.user?.uid
  if (!uid) return
  const url = publicProfileUrl(profile.value?.username || uid)
  const title = `${profile.value?.displayName} on Libratron 3000+`
  if (navigator.share) {
    try {
      await navigator.share({ title, url })
      return
    } catch (err) {
      if ((err as DOMException).name === 'AbortError') return
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    notify('Profile link copied to clipboard')
  } catch {
    notify(url)
  }
}
</script>

<style scoped>
.profile-page {
  max-width: 1100px;
}
.hero-band {
  height: 112px;
  background: linear-gradient(120deg, rgb(var(--v-theme-primary)) 0%, rgb(var(--v-theme-secondary)) 100%);
}
.hero-head {
  margin-top: -56px;
}
.avatar-wrap {
  position: relative;
  flex-shrink: 0;
}
.avatar {
  border: 4px solid rgb(var(--v-theme-surface));
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}
.avatar-btn {
  position: absolute;
  right: 2px;
  bottom: 2px;
}
.bio {
  white-space: pre-line;
}
.fav-cover {
  transition: transform 0.15s ease;
}
.fav-cover:hover {
  transform: scale(1.04);
}
.fav-draggable {
  cursor: grab;
}
.fav-draggable:active {
  cursor: grabbing;
}
.fav-ghost {
  opacity: 0.4;
}
</style>
