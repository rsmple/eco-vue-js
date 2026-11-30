<template>
  <div class="grid grid-cols-4 gap-4 sm:grid-cols-6">
    <div
      v-for="ink in INKS"
      :key="ink.name"
      class="flex flex-col items-center gap-1"
    >
      <WIllustration
        v-slot="{paint}"
        :width="48"
        :height="48"
        class="w-12"
      >
        <rect
          x="4"
          y="4"
          width="40"
          height="40"
          rx="8"
          :fill="ink.paint ? paint[ink.paint] : undefined"
          :class="ink.class"
          class="stroke-line"
        />
      </WIllustration>

      <code class="text-xs">{{ ink.name }}</code>
    </div>
  </div>
</template>

<script lang="ts" setup>
import WIllustration from 'eco-vue-js/dist/components/Illustration/WIllustration.vue'

const INKS: {name: string, class?: string, paint?: 'paper' | 'shade' | 'wash' | 'glow' | 'beam'}[] = [
  {name: 'shade-1', class: 'fill-shade-1'},
  {name: 'shade-2', class: 'fill-shade-2'},
  {name: 'shade-3', class: 'fill-shade-3'},
  {name: 'paper', paint: 'paper'},
  {name: 'shade', paint: 'shade'},
  {name: 'wash', paint: 'wash'},
  {name: 'glow', paint: 'glow'},
  {name: 'beam', paint: 'beam'},
  {name: 'tone-lit', class: 'fill-tone-lit'},
  {name: 'tone-mid', class: 'fill-tone-mid'},
  {name: 'tone-deep', class: 'fill-tone-deep'},
]
</script>
