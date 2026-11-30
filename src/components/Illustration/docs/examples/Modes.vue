<template>
  <div class="grid gap-4 sm:grid-cols-2">
    <div
      v-for="mode in ['light', 'dark']"
      :key="mode"
      :class="mode"
      class="bg-surface text-accent grid gap-4 rounded-xl p-4"
    >
      <div class="flex flex-wrap items-end justify-around gap-2">
        <IllustrationEmptyBed class="w-30" />
        <IllustrationGreenhouseLocked class="w-30" />
        <IllustrationHealthyPlant class="w-30" />
      </div>

      <div class="surface-card flex items-end justify-around gap-2 rounded-lg p-2">
        <IllustrationEmptyBed class="w-16" />
        <IllustrationGreenhouseLocked class="w-16" />
        <IllustrationHealthyPlant class="w-16" />
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import IllustrationEmptyBed from './parts/IllustrationEmptyBed.vue'
import IllustrationGreenhouseLocked from './parts/IllustrationGreenhouseLocked.vue'
import IllustrationHealthyPlant from './parts/IllustrationHealthyPlant.vue'
</script>
