<template>
  <WIllustration
    v-slot="{paint}"
    :semantic-type="semanticType"
  >
    <path
      d="M32 72l48 24v12l-48-24z"
      class="fill-shade-2 stroke-line"
    />

    <path
      d="M80 96l48-24v12l-48 24z"
      class="fill-shade-3 stroke-line"
    />

    <path
      d="M32 72l48-24 48 24-48 24z"
      class="fill-shade-1 stroke-line"
    />

    <path
      d="M42 72l38-19 38 19-38 19z"
      class="fill-shade-3"
    />

    <path
      d="M54.7 78.3l38-19M67.3 84.7l38-19M54.7 65.7l38 19M67.3 59.3l38 19"
      stroke-width="1.5"
      stroke-dasharray="2 3"
      class="stroke-line"
    />

    <g
      v-for="tag in TAGS"
      :key="tag.x"
    >
      <path
        :d="`M${ tag.x } ${ tag.y }v-16`"
        class="stroke-line"
      />

      <rect
        :x="tag.x - 8"
        :y="tag.y - 26"
        width="16"
        height="11"
        rx="2"
        :transform="`rotate(${ tag.tilt } ${ tag.x } ${ tag.y - 20 })`"
        class="fill-shade-1 stroke-line"
      />
    </g>

    <ellipse
      cx="80"
      cy="72"
      rx="22"
      ry="11"
      class="fill-tone-fill/20 stroke-tone-line/60"
      stroke-dasharray="3 3"
    />

    <path
      d="M72 34L58 72a22 11 0 0 0 44 0L88 34z"
      :fill="paint.beam"
    />

    <WIllustrationBadge
      :x="80"
      :y="22"
      :icon="icon"
    />
  </WIllustration>
</template>

<script lang="ts" setup>
import {SemanticType} from 'eco-vue-js/dist/utils/SemanticType'

import WIllustration from 'eco-vue-js/dist/components/Illustration/WIllustration.vue'
import WIllustrationBadge from 'eco-vue-js/dist/components/Illustration/WIllustrationBadge.vue'

import IconSearch from 'eco-vue-js/dist/assets/icons/IconSearch'

const TAGS = [
  {x: 56, y: 68, tilt: -6},
  {x: 104, y: 68, tilt: 5},
]

withDefaults(defineProps<{
  semanticType?: SemanticType
  icon?: SVGComponent
}>(), {
  semanticType: SemanticType.PRIMARY,
  icon: () => IconSearch,
})
</script>
