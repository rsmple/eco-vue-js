<template>
  <div class="grid gap-6 sm:grid-cols-3">
    <div
      v-for="item in ITEMS"
      :key="item.title"
      class="flex flex-col items-center gap-3 text-center"
    >
      <component
        :is="item.component"
        class="w-40"
      />

      <div class="font-semibold">
        {{ item.title }}
      </div>

      <div class="text-description text-sm">
        {{ item.description }}
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import {markRaw} from 'vue'

import IllustrationEmptyBed from './parts/IllustrationEmptyBed.vue'
import IllustrationGreenhouseLocked from './parts/IllustrationGreenhouseLocked.vue'
import IllustrationHealthyPlant from './parts/IllustrationHealthyPlant.vue'

const ITEMS = [
  {component: markRaw(IllustrationEmptyBed), title: 'No plants in this bed', description: 'Nothing matches the filters. Try another bed or clear them.'},
  {component: markRaw(IllustrationGreenhouseLocked), title: 'This greenhouse is private', description: 'Ask its owner to share it with you.'},
  {component: markRaw(IllustrationHealthyPlant), title: 'Every plant is healthy', description: 'No pests or diseases reported this week.'},
]
</script>
