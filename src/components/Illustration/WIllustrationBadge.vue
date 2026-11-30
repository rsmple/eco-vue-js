<template>
  <g :transform="`translate(${ x } ${ y })`">
    <circle
      r="20"
      class="fill-tone-soft"
    />

    <circle
      r="14"
      class="fill-tone-fill"
    />

    <component
      :is="icon"
      v-if="icon"
      x="-9"
      y="-9"
      width="18"
      height="18"
      class="text-tone-on *:stroke-3"
    />

    <g
      v-else
      stroke-width="3"
      class="stroke-tone-on"
    >
      <slot />
    </g>
  </g>
</template>

<script lang="ts" setup>
defineProps<{
  /** Center of the badge in the drawing's units. */
  x: number
  /** Center of the badge in the drawing's units. */
  y: number
  /** A kit icon for the glyph, drawn in on-tone with a stroke as heavy as the drawing's. */
  icon?: SVGComponent
}>()

defineSlots<{
  /** A custom glyph instead of `icon`, drawn around 0,0 within a radius of about 8: strokes are on-tone, fills need `fill-tone-on`. */
  default?: () => void
}>()
</script>
