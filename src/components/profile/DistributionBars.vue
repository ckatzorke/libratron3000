<template>
  <div v-if="entries.length" class="d-flex flex-column ga-3">
    <div v-for="e in entries" :key="e.name">
      <div class="d-flex justify-space-between text-body-2 mb-1">
        <span class="text-truncate">{{ e.name }}</span>
        <span class="text-medium-emphasis ml-2 flex-shrink-0">{{ e.count }} · {{ pct(e.count) }}%</span>
      </div>
      <v-progress-linear
        :model-value="(e.count / max) * 100"
        :color="color"
        bg-color="surface-variant"
        height="8"
        rounded
      />
    </div>
  </div>
  <div v-else class="text-body-2 text-medium-emphasis">No data yet.</div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { CountEntry } from '@/types/profile'

const props = defineProps<{ entries: CountEntry[]; total: number; color: string }>()

// Bars are scaled to the largest entry so small collections still read well.
const max = computed(() => Math.max(1, ...props.entries.map(e => e.count)))

function pct(count: number) {
  return props.total > 0 ? Math.round((count / props.total) * 100) : 0
}
</script>
