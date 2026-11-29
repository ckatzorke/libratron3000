<template>
  <v-dialog v-model="open" max-width="560" scrollable>
    <v-card rounded="lg">
      <v-card-title class="pt-4 px-6">Edit profile</v-card-title>
      <v-card-text class="px-6">
        <v-form ref="formRef" @submit.prevent="save">
          <v-text-field
            v-model="form.displayName"
            label="Display name"
            variant="outlined"
            density="comfortable"
            :rules="[v => !!v?.trim() || 'Required']"
            class="mb-2"
          />
          <v-textarea
            v-model="form.bio"
            label="Bio"
            placeholder="Tell others about yourself and your gaming habits…"
            variant="outlined"
            density="comfortable"
            auto-grow
            rows="3"
            :counter="MAX_BIO_LENGTH"
            :rules="[v => (v?.length ?? 0) <= MAX_BIO_LENGTH || `Max ${MAX_BIO_LENGTH} characters`]"
            class="mb-2"
          />

          <div class="text-subtitle-2 mb-2">Favourites</div>
          <v-select
            v-model="form.favoritePlatform"
            :items="platformItems"
            label="Favourite platform"
            variant="outlined"
            density="comfortable"
            prepend-inner-icon="mdi-controller"
            class="mb-2"
          />
          <v-select
            v-model="form.favoriteGenre"
            :items="genreItems"
            label="Favourite genre"
            variant="outlined"
            density="comfortable"
            prepend-inner-icon="mdi-tag-heart"
            class="mb-2"
          />

          <div class="text-subtitle-2 mb-2">Gaming accounts</div>
          <v-text-field
            v-model="form.psnId"
            label="PSN online ID"
            variant="outlined"
            density="comfortable"
            prepend-inner-icon="mdi-sony-playstation"
            clearable
            class="mb-2"
          />
          <v-text-field
            v-model="form.xboxGamertag"
            label="Xbox gamertag"
            variant="outlined"
            density="comfortable"
            prepend-inner-icon="mdi-microsoft-xbox"
            clearable
            class="mb-2"
          />
          <v-text-field
            v-model="form.steamId"
            label="Steam ID"
            hint="Custom URL name, 17-digit SteamID or profile URL"
            persistent-hint
            variant="outlined"
            density="comfortable"
            prepend-inner-icon="mdi-steam"
            clearable
            class="mb-2"
          />

          <v-btn
            v-if="profile.avatar"
            variant="text"
            color="error"
            prepend-icon="mdi-image-remove"
            class="mt-2 px-0"
            @click="form.removeAvatar = true"
            :disabled="form.removeAvatar"
          >
            {{ form.removeAvatar ? 'Picture will be removed' : 'Remove profile picture' }}
          </v-btn>
        </v-form>
      </v-card-text>
      <v-card-actions class="px-6 pb-4">
        <v-spacer />
        <v-btn variant="text" @click="open = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :loading="saving" @click="save">Save</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import type { Profile } from '@/types/profile'
import { MAX_BIO_LENGTH } from '@/types/profile'
import { platforms } from '@/services/platforms'

const props = defineProps<{
  profile: Profile
  /** Most used platform/genre in the collection, used when no favourite is set. */
  topPlatform?: string
  topGenre?: string
  collectionPlatforms: string[]
  collectionGenres: string[]
}>()

const emit = defineEmits<{ save: [values: Partial<Profile>] }>()
const open = defineModel<boolean>({ default: false })

const formRef = ref<{ validate: () => Promise<{ valid: boolean }> } | null>(null)
const saving = ref(false)

const form = reactive({
  displayName: '',
  bio: '',
  favoritePlatform: null as string | null,
  favoriteGenre: null as string | null,
  psnId: '',
  xboxGamertag: '',
  steamId: '',
  removeAvatar: false
})

watch(open, (isOpen) => {
  if (!isOpen) return
  const p = props.profile
  form.displayName = p.displayName ?? ''
  form.bio = p.bio ?? ''
  form.favoritePlatform = p.favoritePlatform ?? null
  form.favoriteGenre = p.favoriteGenre ?? null
  form.psnId = p.psnId ?? ''
  form.xboxGamertag = p.xboxGamertag ?? ''
  form.steamId = p.steamId ?? ''
  form.removeAvatar = false
  saving.value = false
})

// "null" keeps the favourite dynamic: it follows the most used value.
function withAuto(top: string | undefined, values: string[]) {
  return [
    { title: top ? `Most used — ${top}` : 'Most used in collection', value: null },
    ...[...new Set(values)].sort().map(v => ({ title: v, value: v }))
  ]
}

const platformItems = computed(() =>
  withAuto(props.topPlatform, [...props.collectionPlatforms, ...platforms])
)
const genreItems = computed(() => withAuto(props.topGenre, props.collectionGenres))

async function save() {
  const result = await formRef.value?.validate()
  if (result && !result.valid) return
  saving.value = true
  const values: Partial<Profile> = {
    displayName: form.displayName.trim(),
    bio: form.bio.trim(),
    favoritePlatform: form.favoritePlatform,
    favoriteGenre: form.favoriteGenre,
    psnId: form.psnId?.trim() ?? '',
    xboxGamertag: form.xboxGamertag?.trim() ?? '',
    steamId: form.steamId?.trim() ?? ''
  }
  if (form.removeAvatar) values.avatar = null
  emit('save', values)
}

defineExpose({ done: () => { saving.value = false; open.value = false }, failed: () => { saving.value = false } })
</script>
