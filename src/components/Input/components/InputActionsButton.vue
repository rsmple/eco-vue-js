<template>
  <button
    :disabled="disabled"
    :class="{
      'w-ripple cursor-pointer w-ripple-hover': !disabled,
      'cursor-not-allowed': disabled,
      'h-[calc(var(--w-input-height,2.75rem)-2px)]': top,
      'h-full': !top,
    }"
    class="relative flex w-[calc(var(--w-input-height,2.75rem)-2px)] items-center justify-center rounded-(--w-input-rounded,0.75rem) bg-(--w-input-bg,inherit) text-description select-none"
    :aria-label="label ?? tooltipText"
    :aria-disabled="disabled"
    :aria-pressed="pressed"
    :aria-expanded="expanded"
    @click.stop="$emit('click', $event)"
  >
    <slot name="default">
      <component
        :is="icon"
        class="square-[1.125em]"
      />
    </slot>

    <WTooltip
      v-if="tooltipText && !disabled"
      :text="tooltipText"
      :right="tooltipRight"
      no-touch
    />
  </button>
</template>

<script lang="ts" setup>
import WTooltip from '@/components/Tooltip/WTooltip.vue'

withDefaults(
  defineProps<{
    tooltipText?: string
    tooltipRight?: boolean
    disabled?: boolean
    icon?: SVGComponent
    top?: boolean
    label?: string
    pressed?: boolean
    expanded?: boolean
  }>(),
  {
    tooltipText: undefined,
    icon: undefined,
    label: undefined,
    pressed: undefined,
    expanded: undefined,
  },
)

defineEmits<{
  (e: 'click', value: MouseEvent): void
}>()
</script>