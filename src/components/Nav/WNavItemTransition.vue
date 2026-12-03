<template>
  <TransitionGroup
    enter-active-class="grid overflow-hidden motion-safe:transition-[grid-template-rows]"
    enter-from-class="grid-rows-[0fr]"
    enter-to-class="grid-rows-[1fr]"
    leave-active-class="grid overflow-hidden motion-safe:transition-[grid-template-rows]"
    leave-from-class="grid-rows-[1fr]"
    leave-to-class="grid-rows-[0fr]"
  >
    <slot />
  </TransitionGroup>
</template>

<script setup lang="ts">
defineSlots<{
  /** Nav items. Items added or removed with `v-if` expand and collapse. */
  default?: () => void
}>()
</script>
