<template>
  <a
    :href="withBase('/')"
    :aria-label="site.title"
    class="relative flex items-center gap-2.5 no-underline"
    :class="{'w-ripple rounded-(--w-nav-item-rounded) px-2 py-1.5 w-ripple-hover': compact}"
  >
    <IconLogo class="size-8 text-tone-fill tone-primary" />

    <span class="leading-none">
      <span class="text-xl leading-none font-semibold tracking-tight text-accent sm:text-2xl">EcoVue</span>
      <span
        v-if="!compact"
        class="mx-4 hidden text-base font-medium tracking-[0.2em] text-description uppercase lg:inline"
      >UI Library</span>
    </span>
  </a>
</template>

<script lang="ts" setup>
import {useData, withBase} from 'vitepress'

import IconLogo from '../../../public/logo.svg?component'

defineProps<{
  /** For the nav's top row: without the "UI Library" tagline, filling the row as a nav item does. */
  compact?: boolean
}>()

const {site} = useData()
</script>
