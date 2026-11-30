<template>
  <WIllustration :semantic-type="semanticType">
    <ellipse
      v-for="ripple in RIPPLES"
      :key="ripple.rx"
      cx="80"
      cy="101"
      :rx="ripple.rx"
      :ry="ripple.rx / 5"
      :class="ripple.class"
    />

    <path
      d="M59 78l7 21q14 5 28 0l7-21z"
      class="fill-shade-2"
    />

    <path
      d="M89 78h12l-7 21q-3 1.5-7 2z"
      class="fill-shade-3"
    />

    <path
      d="M59 78l7 21q14 5 28 0l7-21"
      class="stroke-line"
    />

    <path
      d="M55 70v6a25 6 0 0 0 50 0v-6"
      class="fill-shade-1 stroke-line"
    />

    <ellipse
      cx="80"
      cy="70"
      rx="25"
      ry="6"
      class="fill-shade-1 stroke-line"
    />

    <ellipse
      cx="80"
      cy="70.5"
      rx="20"
      ry="4"
      class="fill-shade-3"
    />

    <path
      d="M80 70c0-16-1.5-32 0-50"
      stroke-width="2.5"
      class="stroke-tone-deep"
    />

    <g
      v-for="(leaf, index) in LEAVES"
      :key="index"
    >
      <path
        :d="leaf.lit"
        class="fill-tone-lit"
      />

      <path
        :d="leaf.deep"
        class="fill-tone-mid"
      />
    </g>

    <WIllustrationBadge
      :x="114"
      :y="92"
      :icon="icon"
    />
  </WIllustration>
</template>

<script lang="ts" setup>
import {SemanticType} from 'eco-vue-js/dist/utils/SemanticType'

import WIllustration from 'eco-vue-js/dist/components/Illustration/WIllustration.vue'
import WIllustrationBadge from 'eco-vue-js/dist/components/Illustration/WIllustrationBadge.vue'

import IconCheck from 'eco-vue-js/dist/assets/icons/IconCheck'

type Point = [number, number]

const leafHalves = (base: Point, tip: Point, width: number) => {
  const [dx, dy] = [tip[0] - base[0], tip[1] - base[1]]
  const length = Math.hypot(dx, dy)
  const normal: Point = [-dy / length, dx / length]
  const toLight = normal[0] + normal[1] < 0 ? 1 : -1
  const half = (side: number) => {
    const control = [
      base[0] + dx / 2 + normal[0] * width * 2 * side,
      base[1] + dy / 2 + normal[1] * width * 2 * side,
    ]

    return `M${ base }Q${ control } ${ tip }z`
  }

  return {lit: half(toLight), deep: half(-toLight)}
}

const LEAVES = [
  leafHalves([80, 64], [104, 57], 6),
  leafHalves([80, 60], [50, 46], 9),
  leafHalves([80, 50], [111, 34], 10),
  leafHalves([80, 38], [58, 22], 8),
  leafHalves([80, 22], [81, 2], 6),
]

const RIPPLES = [
  {rx: 34, class: 'stroke-tone-mid/70'},
  {rx: 48, class: 'stroke-tone-mid/40'},
  {rx: 62, class: 'stroke-tone-mid/20'},
]

withDefaults(defineProps<{
  semanticType?: SemanticType
  icon?: SVGComponent
}>(), {
  semanticType: SemanticType.POSITIVE,
  icon: () => IconCheck,
})
</script>
