<template>
  <div
    class="relative my-px flex height-9 flex-1 items-center justify-center w-ripple-trigger select-none"
    :class="{
      'text-accent': !isSelected && !isOutOfMonth,
      'text-description': !isSelected && isOutOfMonth,
      'selected text-surface': isSelected,
      'cursor-not-allowed': isDisabled,
      'cursor-pointer': !isDisabled && !readonly,
      'hover-enabled': isHoverEnabled,
    }"
    @click="!isDisabled && !readonly && $emit('click:day', startOfDay)"
    @mouseenter="!isDisabled && !readonly && isHoverEnabled && $emit('hover:day', startOfDay)"
  >
    <div
      v-show="isBetweenRange || (isFrom || isTo && !(isFrom && isTo)) || isDisabled"
      class="absolute h-9 opacity-50"
      :class="{
        'border-y border-solid border-tone-line tone-primary': isHoverEnabled && !isDisabled,
        'bg-tone-fill tone-primary': !isHoverEnabled && !isDisabled,
        'bg-surface-inset': isDisabled,
        'w-full': isBetweenRange || isDisabled,
        'left-1/2 w-1/2': isFrom && !isTo,
        'right-1/2 w-1/2': !isFrom && isTo,
      }"
    />

    <div
      class="relative flex square-9 items-center justify-center rounded-full"
      :class="{
        'w-ripple w-ripple-hover': !isDisabled && !readonly,
        'opacity-50': isDisabled,
        'bg-tone-fill font-semibold text-tone-on tone-primary': isSelected,
        'bg-tone-fill font-semibold text-tone-on tone-negative': !isSelected && isToday,
      }"
    >
      <div class="font-normal">
        {{ startOfDay.getDate() }}
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import type {DateRange} from '../models/types'

import {computed} from 'vue'

import {isSameDate} from '@/utils/dateTime'

const props = defineProps<{
  startOfMonth: Date
  startOfDay: Date
  dateRange?: DateRange
  isBetween: boolean
  isWeekOutOfMonth: boolean
  isHoverEnabled: boolean
  disabled?: boolean
  readonly?: boolean
  minDate?: Date
  maxDate?: Date
  isToday: boolean
}>()

defineEmits<{
  (e: 'click:day', value: Date): void
  (e: 'hover:day', value: Date): void
}>()

const isOutOfMonth = computed(() => {
  if (!props.isWeekOutOfMonth) return false

  return props.startOfDay.getMonth() !== props.startOfMonth.getMonth()
})

const isFrom = computed(() => {
  if (!props.dateRange) return false

  return isSameDate(props.startOfDay, props.dateRange.from)
})

const isTo = computed(() => {
  if (!props.dateRange) return false

  return isSameDate(props.startOfDay, props.dateRange.to)
})

const isSelected = computed(() => {
  if (!props.dateRange) return false

  return isFrom.value || isTo.value
})

const isBeforeTo = computed(() => {
  if (!props.dateRange) return false
  if (isSelected.value) return false

  return props.dateRange.to > props.startOfDay
})

const isAfterFrom = computed(() => {
  if (!props.dateRange) return false
  if (isSelected.value) return false

  return props.dateRange.from < props.startOfDay
})

const isBetweenRange = computed(() => {
  if (props.isBetween) return true
  if (isSelected.value) return false

  return isBeforeTo.value && isAfterFrom.value
})

const isDisabled = computed(() => {
  if (props.disabled) return true

  if (props.minDate && props.minDate > props.startOfDay) return true

  if (props.maxDate && props.maxDate < props.startOfDay) return true

  return false
})
</script>
