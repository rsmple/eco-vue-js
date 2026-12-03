<template>
  <div class="h-1 w-full bg-surface-inset">
    <div
      class="h-full bg-tone-fill tone-primary motion-safe:transition-[width]"
      :style="{
        width: modelValue + '%',
      }"
    />
  </div>
</template>

<script setup lang="ts">
defineProps<{
  /** Filled part, from 0 to 100. */
  modelValue: number
}>()
</script>