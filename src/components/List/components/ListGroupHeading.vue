<template>
  <div
    role="heading"
    aria-level="3"
    class="
      w-list-group-heading z-2 col-span-full bg-surface pb-2
      sm:sticky sm:px-(--w-list-padding,1rem) sm-not:px---inner-margin list:left---left-inner list:w---width-inner list:pt-2
    "
    :style="{top: `calc(var(--w-list-header-top,var(--header-height,0px)) + ${ headerHeight ?? 0 }px)`}"
  >
    <slot />
  </div>
</template>

<script lang="ts" setup>
import {inject} from 'vue'

import {wInfiniteListHeaderHeight} from '@/components/InfiniteList/models/injection'

// Read here and not in the list's row slot, so a new header height re-renders only the headings.
const headerHeight = inject(wInfiniteListHeaderHeight, null)
</script>
