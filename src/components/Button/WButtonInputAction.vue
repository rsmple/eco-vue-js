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
      :top="tooltipTop"
      no-touch
    />
  </button>
</template>

<script lang="ts" setup>
import WTooltip from '@/components/Tooltip/WTooltip.vue'

withDefaults(
  defineProps<{
    /** Tooltip text, which also names the button when `label` is not set. Not shown while disabled. */
    tooltipText?: string
    /** Opens the tooltip to the right instead of below, such as beside a textarea's top edge. */
    tooltipRight?: boolean
    /** Opens the tooltip to the top instead of below. */
    tooltipTop?: boolean
    /** Grays the button out and ignores clicks. */
    disabled?: boolean
    /** Icon of the button. The default slot replaces it. */
    icon?: SVGComponent
    /** One input row tall, for a field that can grow, such as a textarea: otherwise it takes the field's full height. */
    top?: boolean
    /** Names the button for screen readers, in place of `tooltipText`. */
    label?: string
    /** For a toggle: whether it is on, as `aria-pressed`. Leave out for a plain button. */
    pressed?: boolean
    /** For a button that opens a menu: whether it is open, as `aria-expanded`. */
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

defineSlots<{
  /** Content of the button, in place of `icon`. */
  default?: () => void
}>()
</script>