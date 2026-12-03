<template>
  <div
    class="relative w-full overflow-hidden rounded-full bg-surface-inset select-none"
    :class="{'cursor-progress': modelValue < 100}"
    role="progressbar"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-valuenow="modelValue > 0 ? Math.min(modelValue, 100) : undefined"
    :aria-busy="modelValue < 100"
  >
    <!-- Waiting to start: a band sweeps the empty track. -->
    <div
      v-if="modelValue <= 0"
      class="absolute inset-0 bg-linear-to-r from-transparent from-33% via-tone/20 via-50% to-transparent to-67% tone-primary [--tiker-duration:1.4s] motion-safe:animate-sweep"
    />

    <div
      v-else
      class="relative h-full overflow-hidden rounded-full bg-linear-to-r from-primary-dark to-primary ease-out motion-safe:transition-[width] motion-safe:duration-500"
      :style="{width: Math.min(modelValue, 100) + '%'}"
    >
      <!-- Running: a light sweeps the fill. Done: the full bar pulses. -->
      <div
        class="absolute inset-0"
        :class="modelValue < 100
          ? 'motion-safe:animate-sweep bg-linear-to-r from-transparent from-33% via-default/40 via-50% to-transparent to-67% [--tiker-duration:1.6s]'
          : 'bg-default/30 motion-safe:animate-pulse'"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  /** Filled part, from 0 to 100. At 0 a band sweeps the empty track, while waiting to start; at 100 the full bar pulses. */
  modelValue: number
}>()
</script>
