<template>
  <button
    class="w-ripple relative flex justify-center rounded-2xl p-4 w-ripple-hover"
    :class="{
      'bg-tone/10 text-tone tone-primary': active,
      'text-description': !active,
    }"
    :aria-pressed="active"
    :aria-label="label"
    @click="$emit('click', $event)"
  >
    <component
      :is="icon"
      class="square-6"
    />
  </button>
</template>

<script setup lang="ts">
defineProps<{
  icon: SVGComponent
  label: string
  active: boolean
}>()

defineEmits<{
  (e: 'click', value: MouseEvent): void
}>()
</script>