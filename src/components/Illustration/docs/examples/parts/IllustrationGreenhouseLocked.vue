<template>
  <WIllustration :semantic-type="semanticType">
    <path
      :d="FRONT"
      class="fill-shade-2"
    />

    <path
      :d="SIDE"
      class="fill-shade-3"
    />

    <path
      :d="ROOF"
      class="fill-shade-1"
    />

    <g class="fill-line">
      <circle
        v-for="bush in BUSHES"
        :key="bush.x"
        :cx="bush.x"
        :cy="bush.y"
        :r="bush.r"
      />

      <path d="M98 76c-2-10 2-18 9-24-1 9-4 17-9 24zM108 71c0-9 4-16 11-20-2 8-6 14-11 20z" />
    </g>

    <path
      v-for="face in [FRONT, SIDE, ROOF]"
      :key="face"
      :d="face"
      class="fill-surface-raised/40 stroke-line"
    />

    <path
      d="M44 80V36.7M56 86V42.7M32 59l36 18M86.7 82.7v-30M105.3 73.3v-30M68 77l56-28M86.7 52.7l-18-29M105.3 43.3l-18-29"
      class="stroke-line"
    />

    <path
      d="M36 62l5-5M36 70l6-6M60 30l5-3M100 22l6-3"
      class="stroke-surface-raised/70"
    />

    <path
      d="M46 81.5l9 4.5V67l-9-4.5z"
      class="fill-shade-3 stroke-line"
    />

    <WIllustrationBadge
      :x="120"
      :y="86"
      :icon="icon"
    />
  </WIllustration>
</template>

<script lang="ts" setup>
import {SemanticType} from 'eco-vue-js/dist/utils/SemanticType'

import WIllustration from 'eco-vue-js/dist/components/Illustration/WIllustration.vue'
import WIllustrationBadge from 'eco-vue-js/dist/components/Illustration/WIllustrationBadge.vue'

import IconLock from 'eco-vue-js/dist/assets/icons/IconLock'

const FRONT = 'M32 74l36 18V62L50 33 32 44z'
const SIDE = 'M68 92l56-28V34L68 62z'
const ROOF = 'M68 62l56-28-18-29-56 28z'

const BUSHES = [
  {x: 39, y: 72, r: 5},
  {x: 61, y: 82, r: 6},
  {x: 78, y: 81, r: 6},
  {x: 116, y: 61, r: 6},
]

withDefaults(defineProps<{
  semanticType?: SemanticType
  icon?: SVGComponent
}>(), {
  semanticType: SemanticType.WARNING,
  icon: () => IconLock,
})
</script>
