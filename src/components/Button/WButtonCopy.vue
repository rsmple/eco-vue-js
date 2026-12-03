<template>
  <span class="relative inline-grid min-w-[1.25em] items-center justify-center select-none">
    <template v-if="!noInline">&nbsp;</template>
    <button
      class="w-hover-circle-trigger -m-2 inline-block cursor-pointer p-2 text-description"
      :class="noInline ? undefined : 'absolute'"
      @click.stop="doCopy()"
    >
      <div class="w-hover-circle relative">
        <component
          :is="iconCopy"
          class="square-[1.25em]"
          :class="{
            'text-tone tone-primary': copied
          }"
        />
      </div>

      <WTooltip
        class="pointer-events-none"
        :text="getText('copy')"
        no-touch
      />
    </button>
  </span>
</template>

<script lang="ts" setup>
import {toRef} from 'vue'

import WTooltip from '@/components/Tooltip/WTooltip.vue'

import {getText} from '@/utils/texts'
import {useCopy} from '@/utils/useCopy'

const props = defineProps<{
  /** Text copied to the clipboard on click. */
  value: string
  /** Lays the button out as a regular block instead of sizing it to one line of the surrounding text. */
  noInline?: boolean
}>()

const {doCopy, iconCopy, copied} = useCopy(toRef(props, 'value'))
</script>
