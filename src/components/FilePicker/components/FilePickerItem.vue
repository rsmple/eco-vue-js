<template>
  <div class="grid height-52 justify-items-center gap-2">
    <div class="relative flex square-44 items-center justify-center">
      <slot
        v-if="!hasError"
        name="positive"
      >
        <IconCheckCircle class="square-36 text-tone tone-positive" />
      </slot>
  
      <slot
        v-else
        name="negative"
      >
        <IconCloseCircle class="square-36 text-tone tone-negative" />
      </slot>

      <button
        class="w-ripple absolute top-0 right-0 flex square-5 items-center justify-center rounded-full outline-none hover:bg-accent/5"
        :aria-label="getText('removeFile')"
        @click.stop.prevent="$emit('click:cancel')"
      >
        <IconCancel class="square-3 text-description" />
      </button>
    </div>

    <div class="truncate text-center font-normal text-accent">
      {{ name }}
    </div>
  </div>
</template>

<script lang="ts" setup>
import IconCancel from '@/assets/icons/IconCancel.svg?component'
import IconCheckCircle from '@/assets/icons/IconCheckCircle.svg?component'
import IconCloseCircle from '@/assets/icons/IconCloseCircle.svg?component'

import {getText} from '@/utils/texts'

defineProps<{
  name?: string
  hasError?: boolean
}>()

defineEmits<{
  (e: 'click:cancel'): void
}>()
</script>
