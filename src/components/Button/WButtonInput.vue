<template>
  <WSkeleton
    v-if="skeleton"
    class="w-skeleton-h---w-input-height w-skeleton-rounded-(--w-input-rounded,0.75rem) w-skeleton-w---w-input-height"
  />

  <component
    :is="to ? WRouterLink : 'button'"
    v-else
    v-bind="to ? {to} : undefined"
    class="
      relative flex square---w-input-height items-center justify-center rounded-(--w-input-rounded,0.75rem)
      border border-solid border-line-subtle bg-surface select-none w-ripple-border
    "
    :class="[{
      'cursor-not-allowed opacity-50': disabled,
      'w-ripple cursor-pointer w-ripple-hover': !disabled,
      'cursor-progress': loading,
      'border-tone-line': active,
      'text-tone tone-primary': active && !semanticType,
    }, semanticType ? semanticTypeTextMap[semanticType] : undefined]"
    :disabled="disabled"
    :aria-label="tooltipText"
    @click.stop.prevent="!disabled && !loading && $emit('click', $event)"
    @mousedown.stop.prevent
  >
    <WSpinner
      v-if="loading"
      class="square-[1.125em]"
    />

    <component
      :is="icon"
      v-else
      class="square-[1.125em]"
    />

    <WCounter
      v-if="counter"
      :count="counter"
      :semantic-type="semanticType ?? SemanticType.NEGATIVE"
      class="pointer-events-none absolute -top-2 -right-2 text-2xs"
    />

    <WTooltip
      v-if="tooltipText || $slots.tooltip"
      :text="tooltipText"
      :right="tooltipRight"
      :top="tooltipTop"
      no-touch
    >
      <template
        v-if="$slots.tooltip"
        #default
      >
        <slot name="tooltip" />
      </template>
    </WTooltip>
  </component>
</template>

<script setup lang="ts">
import type {LinkProps} from '@/types/types'

import WCounter from '@/components/Counter/WCounter.vue'
import WRouterLink from '@/components/RouterLink/WRouterLink.vue'
import WSkeleton from '@/components/Skeleton/WSkeleton.vue'
import WSpinner from '@/components/Spinner/WSpinner.vue'
import WTooltip from '@/components/Tooltip/WTooltip.vue'

import {SemanticType, useSemanticTypeTextMap} from '@/utils/SemanticType'

defineProps<{
  /** Icon of the button. */
  icon: SVGComponent
  /** Router location — renders a router link. Needs vue-router installed in the app. */
  to?: LinkProps['to']
  /** Tooltip text, which also names the button. */
  tooltipText?: string
  /** Opens the tooltip to the right instead of below. */
  tooltipRight?: boolean
  /** Opens the tooltip to the top instead of below. */
  tooltipTop?: boolean
  /** Shows a spinner instead of the icon and ignores clicks. */
  loading?: boolean
  /** Shows a placeholder instead of the button. */
  skeleton?: boolean
  /** Grays the button out and ignores clicks. */
  disabled?: boolean
  /** Highlights the button, such as while the menu it opens is shown. */
  active?: boolean
  /** Count in a badge on the corner, such as of the items the button goes through; none at 0. Say it in `tooltipText` too, which names the button. */
  counter?: number
  /** Colors the icon and the badge, and the border while `active`. */
  semanticType?: SemanticType
}>()

const semanticTypeTextMap = useSemanticTypeTextMap()

defineEmits<{
  /** The button was clicked, unless it is disabled or loading. */
  (e: 'click', value: MouseEvent): void
}>()

defineSlots<{
  /** Rich content of the tooltip, replacing `tooltipText`. */
  tooltip?: () => void
}>()
</script>