<template>
  <div
    class="w-skeleton w-option-has-bg bg-tone-soft tone-primary w-skeleton-opacity-50 motion-safe:before:animate-ticker dark:w-skeleton-opacity-5"
    :style="{'--skeleton-width-internal': skeletonWidth + '%'}"
  >
    <slot />
  </div>
</template>

<script lang="ts" setup>
import {computed, useId} from 'vue'

defineSlots<{
  /** Content inside the placeholder. With `w-skeleton-w-max` and hidden with `opacity-0`, it sizes the skeleton to the content it stands for. */
  default?: () => void
}>()

const id = useId()

const skeletonWidth = computed(() => {
  let hash = 0
  for (let i = 0; i < id.length; i++) {
    const char = id.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash
  }

  return Math.abs(hash % 41) + 40 // 40-80%
})
</script>