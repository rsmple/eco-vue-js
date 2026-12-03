<template>
  <component
    v-bind="{
      ...(disabled
        ? {}
        : tag === 'a'
          ? {href, target}
          : to !== undefined
            ? {to, replace, target}
            : {})
    }"
    :is="to !== undefined ? disabled ? 'a' : WRouterLink : tag ?? 'button'"
    :disabled="disabled || disableMessage !== undefined"
    :role="disabled && (to !== undefined || tag === 'a') ? 'link' : undefined"
    :aria-disabled="disabled && (to !== undefined || tag === 'a') ? true : undefined"
    :aria-label="label ?? tooltipText ?? title"
    :aria-busy="loading || undefined"
    class="
      relative isolate flex items-center
      bg-none no-underline outline-none
      select-none disabled:cursor-not-allowed disabled:text-description
    "
    :class="{
      'w-ripple cursor-pointer w-ripple-hover tone-primary before:text-tone hover:text-tone': !disabled && !disableMessage && !loading,
      'w-ripple-active text-tone tone-primary': active,
      'text-accent': !active,
      'cursor-not-allowed': disabled || disableMessage,
      'cursor-progress': loading,
    }"
    @click="!disabled && !disableMessage && !loading && $emit('click', $event)"
  >
    <div
      class="z-10 flex h---w-input-height items-center gap-2 px-(--w-list-padding,1rem) sm-not:px---inner-margin" 
      :class="{
        'opacity-0': loading,
      }"
    >
      <component
        :is="icon"
        class="square-[1.25em]"
      />

      <div
        v-if="title"
        class="font-normal whitespace-nowrap"
        :class="!overlay ? 'sm-not:hidden' : undefined"
      >
        {{ title }}
      </div>
    </div>

    <div
      v-if="loading" 
      class="absolute inset-0 z-10 flex items-center justify-center text-description"
    >
      <WSpinner class="square-5" />
    </div>

    <WTooltip
      v-if="disableMessage || tooltipText"
      :text="disableMessage ?? tooltipText"
      top
      static
    >
      <template
        v-if="$slots.tooltip"
        #default
      >
        <slot name="tooltip" />
      </template>
    </WTooltip>

    <WShine v-if="!disabled && !disableMessage && !loading && !overlay" />

    <slot />
  </component>
</template>

<script lang="ts" setup>
import type {LinkProps} from '@/types/types'

import WRouterLink from '@/components/RouterLink/WRouterLink.vue'
import WShine from '@/components/Shine/WShine.vue'
import WSpinner from '@/components/Spinner/WSpinner.vue'
import WTooltip from '@/components/Tooltip/WTooltip.vue'

import {useOverlayFrame} from '@/utils/Overlay'

defineProps<{
  /** Text after the icon. Hidden on phones, except in the More menu. */
  title?: string
  /** Name for screen readers. Defaults to `tooltipText`, then `title`. */
  label?: string
  /** Icon of the action. */
  icon: SVGComponent
  /** Disables the action and shows this text in its tooltip, e.g. "No selected items". */
  disableMessage?: string
  /** Disables the action. */
  disabled?: boolean
  /** Marks the action as on, e.g. a filter that is applied. */
  active?: boolean
  /** Shows a spinner over the action and ignores clicks. */
  loading?: boolean
  /** Tooltip text. */
  tooltipText?: string
  /** Router location — renders a router link. Needs vue-router installed in the app. */
  to?: LinkProps['to']
  /** Element rendered without `to`, e.g. `a` for a link with `href`. Defaults to `button`. */
  tag?: keyof HTMLElementTagNameMap
  /** Link URL when `tag` is `a`. */
  href?: string
  /** `target` attribute of the link. */
  target?: '_self' | '_blank' | '_parent' | '_top'
  /** Replaces the current history entry instead of adding one, with `to`. */
  replace?: boolean
}>()

defineEmits<{
  /** The action was clicked, unless it is disabled or loading. */
  (e: 'click', value: MouseEvent): void
}>()

defineSlots<{
  /** Slot for absolute positioned content, like counter */
  default?: () => void
  /** Rich content of the tooltip, replacing `disableMessage` or `tooltipText`. */
  tooltip?: () => void
}>()

const overlay = useOverlayFrame()
</script>
