<template>
  <v-dialog v-model="open" max-width="560">
    <v-card rounded="lg">
      <v-card-title class="pt-4 px-6">All-time favourites</v-card-title>
      <v-card-subtitle class="px-6">
        Pick up to {{ MAX_FAVORITE_GAMES }} games from your collection, in order.
      </v-card-subtitle>
      <v-card-text class="px-6">
        <v-autocomplete
          v-model="selected"
          :items="items"
          item-title="title"
          item-value="id"
          label="Search your collection"
          variant="outlined"
          multiple
          clear-on-select
          chips
          closable-chips
          :counter="MAX_FAVORITE_GAMES"
          :hint="selected.length >= MAX_FAVORITE_GAMES ? 'Maximum reached — remove one to pick another' : ''"
          persistent-hint
          @update:model-value="limit"
        >
          <template #item="{ props: itemProps, item }">
            <v-list-item
              v-bind="itemProps"
              :subtitle="item.raw.platform"
              :disabled="selected.length >= MAX_FAVORITE_GAMES && !selected.includes(item.raw.id)"
            >
              <template #prepend>
                <v-avatar rounded="sm" size="36">
                  <v-img :src="thumbnail(item.raw.cover)" cover>
                    <template #error><v-img src="/assets/dummy.png" cover /></template>
                  </v-img>
                </v-avatar>
              </template>
            </v-list-item>
          </template>
        </v-autocomplete>
      </v-card-text>
      <v-card-actions class="px-6 pb-4">
        <v-spacer />
        <v-btn variant="text" @click="open = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" @click="save">Save</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Game } from '@/types/game'
import type { FavoriteGame } from '@/types/profile'
import { MAX_FAVORITE_GAMES } from '@/types/profile'
import { thumbnail } from '@/services/igdb'

const props = defineProps<{ games: Game[]; current: FavoriteGame[] }>()
const emit = defineEmits<{ save: [favorites: FavoriteGame[]] }>()
const open = defineModel<boolean>({ default: false })

const selected = ref<string[]>([])

watch(open, (isOpen) => {
  if (isOpen) selected.value = props.current.map(f => f.id)
})

const items = computed(() =>
  [...props.games]
    .filter((g): g is Game & { id: string } => !!g.id)
    .sort((a, b) => a.title.localeCompare(b.title))
)

function limit(ids: string[]) {
  if (ids.length > MAX_FAVORITE_GAMES) selected.value = ids.slice(0, MAX_FAVORITE_GAMES)
}

function save() {
  const byId = new Map(items.value.map(g => [g.id, g]))
  const favorites: FavoriteGame[] = selected.value.flatMap(id => {
    const g = byId.get(id)
    if (!g) return []
    const fav: FavoriteGame = { id, title: g.title }
    if (g.cover) fav.cover = g.cover
    if (g.platform) fav.platform = g.platform
    return [fav]
  })
  emit('save', favorites)
  open.value = false
}
</script>
