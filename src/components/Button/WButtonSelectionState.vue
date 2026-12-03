<template>
  <div class="grid h---w-input-height grid-cols-[1fr_auto] gap-3 sm-not:gap-1">
    <div class="self-center truncate font-normal whitespace-nowrap text-description sm-not:text-xs">
      <slot />
    </div>

    <button
      class="w-ripple relative flex cursor-pointer items-center justify-self-end px-(--w-list-padding,1rem) text-description w-ripple-hover select-none sm-not:px---inner-margin"
      :aria-label="getText('clearSelection')"
      @click="$emit('click', $event)"
    >
      <IconCancel class="square-[1.25em]" />
    </button>
  </div>
</template>

<script setup lang="ts">
import IconCancel from '@/assets/icons/IconCancel.svg?component'

import {getText} from '@/utils/texts'

defineEmits<{
  /** The clear button was clicked. */
  (e: 'click', value: MouseEvent): void
}>()

defineSlots<{
  /** The selection count, such as "Selected 3 items". */
  default?: () => void
}>()
</script>