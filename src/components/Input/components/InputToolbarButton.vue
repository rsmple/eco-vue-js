<template>
  <button
    class="group/toolbar relative pt-2 pb-1 text-accent first-not:-ml-px"
    :class="{
      'cursor-not-allowed opacity-50': disabled,
      'w-ripple cursor-pointer w-ripple-hover': !disabled,
      'before:opacity-10': !disabled && active,
    }"
    :aria-label="label ?? tooltip ?? title"
    @click="!disabled && $emit('click', $event)"
    @mouseenter="!disabled && $emit('mouseenter', $event)"
    @mouseleave="!disabled && $emit('mouseleave', $event)"
  >
    <div class="border-r border-solid border-line px-2 whitespace-nowrap group-last/toolbar:border-r-0">
      <component
        :is="icon"
        class="mt-[-0.25em] inline square-[1.25em]"
      /> {{ title ?? '' }}
    </div>

    <WTooltip
      v-if="tooltip"
      :text="tooltip"
      top
    />
  </button>
</template>

<script setup lang="ts">
import WTooltip from '@/components/Tooltip/WTooltip.vue'

defineProps<{
  title: string | undefined
  icon: SVGComponent | undefined
  tooltip: string | undefined
  disabled: boolean | undefined
  label: string | undefined
  active?: boolean
}>()

defineEmits<{
  (e: 'click', value: MouseEvent): void
  (e: 'mouseenter', value: MouseEvent): void
  (e: 'mouseleave', value: MouseEvent): void
}>()
</script>