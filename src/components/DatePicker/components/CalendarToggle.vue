<template>
  <div class="my-2 flex h-8 w-full items-center">
    <div
      class="relative mr-auto flex square-8 items-center justify-center rounded-xl text-description select-none"
      :class="disabledPrevious
        ? 'cursor-not-allowed opacity-50'
        : 'w-ripple tone-primary hover:surface-fill cursor-pointer'"
      @click="!disabledPrevious && $emit('click:previous')"
    >
      <IconArrow class="-ml-1 rotate-90" />
    </div>

    <div class="relative overflow-hidden">
      <Transition
        enter-active-class="w-full motion-safe:transition-transform motion-safe:duration-250"
        leave-active-class="absolute top-0 w-full motion-safe:transition-transform motion-safe:duration-250"
        enter-from-class="translate-x-[calc(100%*var(--direction-factor))]"
        leave-to-class="translate-x-[calc(100%*var(--direction-factor)*-1)]"
      >
        <div
          :key="text"
          class="w-14 text-center font-medium text-accent select-none"
        >
          {{ text }}
        </div>
      </Transition>
    </div>

    <div
      class="relative ml-auto flex square-8 items-center justify-center rounded-xl text-description select-none"
      :class="disabledNext
        ? 'cursor-not-allowed opacity-50'
        : 'w-ripple tone-primary hover:surface-fill cursor-pointer'"
      @click="!disabledNext && $emit('click:next')"
    >
      <IconArrow class="-mr-1 -rotate-90" />
    </div>
  </div>
</template>

<script lang="ts" setup>
import IconArrow from '@/assets/icons/IconArrow.svg?component'

defineProps<{
  text: string
  disabledPrevious?: boolean
  disabledNext?: boolean
}>()

defineEmits<{
  (e: 'click:next'): void
  (e: 'click:previous'): void
}>()
</script>
