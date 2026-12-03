<template>
  <button
    ref="closeButton"
    class="absolute top-0 left-0 -z-10 size-full cursor-pointer outline-none"
    :aria-label="getText('closeModal')"
    @click="$emit('click', $event)"
  />
</template>

<script lang="ts" setup>
import {onMounted, useTemplateRef} from 'vue'

import {getText} from '@/utils/texts'

defineEmits<{
  (e: 'click', value: MouseEvent): void
}>()

const closeButtonRef = useTemplateRef('closeButton')

onMounted(() => {
  closeButtonRef.value?.focus()
})
</script>