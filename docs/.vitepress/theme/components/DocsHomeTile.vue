<template>
  <div class="grid content-start gap-4 surface-card w-chart-heatmap-bg-surface">
    <div class="flex items-center justify-between gap-2">
      <span class="font-semibold">{{ title }}</span>

      <a
        :href="withBase(link)"
        class="text-sm font-medium text-description hover:text-accent"
      >
        Docs →
      </a>
    </div>

    <slot />
  </div>
</template>

<script lang="ts" setup>
import {withBase} from 'vitepress'

defineProps<{
  title: string
  link: string
}>()
</script>
