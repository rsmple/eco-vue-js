<template>
  <svg
    :viewBox="`0 0 ${ width } ${ height }`"
    :width="width"
    :height="height"
    fill="none"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    class="w-illustration"
    :class="illustrationToneMap[semanticType]"
  >
    <defs>
      <linearGradient
        :id="`${ id }-paper`"
        x2="0"
        y2="1"
      >
        <stop style="stop-color: var(--w-surface-raised)" />
        <stop
          offset="1"
          style="stop-color: var(--w-shade-1)"
        />
      </linearGradient>

      <linearGradient
        :id="`${ id }-shade`"
        x2="0"
        y2="1"
      >
        <stop style="stop-color: var(--w-shade-2)" />
        <stop
          offset="1"
          style="stop-color: var(--w-shade-3)"
        />
      </linearGradient>

      <linearGradient
        :id="`${ id }-wash`"
        x2="0"
        y2="1"
      >
        <stop style="stop-color: var(--w-tone-fill); stop-opacity: 0.4" />
        <stop
          offset="1"
          style="stop-color: var(--w-tone-fill); stop-opacity: 0.05"
        />
      </linearGradient>

      <linearGradient
        :id="`${ id }-beam`"
        x2="0"
        y2="1"
      >
        <stop style="stop-color: var(--w-tone-fill); stop-opacity: 0.06" />
        <stop
          offset="1"
          style="stop-color: var(--w-tone-fill); stop-opacity: 0.4"
        />
      </linearGradient>

      <radialGradient :id="`${ id }-glow`">
        <stop style="stop-color: var(--w-tone-fill); stop-opacity: 0.28" />
        <stop
          offset="0.6"
          style="stop-color: var(--w-tone-fill); stop-opacity: 0.08"
        />
        <stop
          offset="1"
          style="stop-color: var(--w-tone-fill); stop-opacity: 0"
        />
      </radialGradient>
    </defs>

    <slot :paint="paint" />
  </svg>
</template>

<script lang="ts" setup>
import {useId} from 'vue'

import {SemanticType} from '@/utils/SemanticType'

import {illustrationToneMap} from './models/illustrationTone'

withDefaults(defineProps<{
  /** The accent: the hero, the badge and any light take this tone, everything else stays in shades. */
  semanticType?: SemanticType
  /** Width of the drawing in its own units, and its default size in px. */
  width?: number
  /** Height of the drawing in its own units, and its default size in px. */
  height?: number
}>(), {
  semanticType: SemanticType.PRIMARY,
  width: 160,
  height: 120,
})

defineSlots<{
  /** The drawing. `paint` holds the shared gradients as `fill` or `stroke` values. */
  default: (props: {paint: IllustrationPaint}) => void
}>()

const id = useId()

const paint: IllustrationPaint = {
  paper: `url(#${ id }-paper)`,
  shade: `url(#${ id }-shade)`,
  wash: `url(#${ id }-wash)`,
  glow: `url(#${ id }-glow)`,
  beam: `url(#${ id }-beam)`,
}
</script>

<script lang="ts">
/**
 * Gradients a drawing paints with: `paper` (surface to shade 1, for sheets with volume), `shade` (shade 2 to 3), `wash`
 * (the tone, fading top to bottom, for glass and tinted areas) and `glow` (the tone, fading out from the center) and
 * `beam` (the tone, from clear at the top to brightest at the bottom, for light cast from a source onto a surface).
 */
export type IllustrationPaint = Record<'paper' | 'shade' | 'wash' | 'glow' | 'beam', string>
</script>
