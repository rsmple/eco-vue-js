<template>
  <div
    ref="element"
    class="w-shine pointer-events-none absolute inset-0 overflow-hidden rounded-inherit motion-reduce:hidden print:hidden sm-not:hidden"
  >
    <div
      class="pointer-events-none absolute h-full w-screen bg-primary-light/70 bg-clip-border dark:bg-primary-light/50"
      :style="{
        'mask': `url(#${id})`,
        '-webkit-mask': `url(#${id})`,
        'left': `-${left}px`
      }"
    />
  </div>
</template>

<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref, useTemplateRef} from 'vue'

import {useShine} from './use/useShine'

const {id} = useShine()

const elementRef = useTemplateRef('element')
const left = ref(0)

let observer: ResizeObserver | null = null

onMounted(() => {
  if (!elementRef.value) return

  observer = new ResizeObserver(() => {
    if (!elementRef.value) return
    left.value = elementRef.value.getBoundingClientRect().left
    observer?.disconnect()
    observer = null
  })

  observer.observe(elementRef.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
})
</script>