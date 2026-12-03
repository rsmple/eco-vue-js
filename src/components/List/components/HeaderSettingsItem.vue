<template>
  <div
    :draggable="isDraggable"
    class="grid grid-cols-[1.75rem_1fr_auto] bg-surface text-description select-none"
    :class="{
      'opacity-[0.001]': isDragging,
      'opacity-50': !fieldConfig.visible && !isDragging,
    }"
    :style="{order}"
    @dragstart="!disabledDrag && startDrag()"
    @dragend="!disabledDrag && endDrag()"
    @dragenter="!isDraggable && $emit('drag:enter', order)"
    @dragover.stop.prevent=""
  >
    <button
      v-if="!disabledDrag"
      class="w-ripple relative flex cursor-grab items-center justify-center w-ripple-hover active:cursor-grabbing"
      :aria-label="getText('reorderField')"
      @mousedown="initDrag"
    >
      <IconDrag class="rotate-90" />
    </button>

    <div class="col-start-2 self-center truncate px-2 py-1 font-semibold">
      {{ typeof field.meta.title === 'string' ? field.meta.title : field.meta.title(queryParams) }}
    </div>

    <button
      class="w-ripple relative flex items-center px-2 w-ripple-hover"
      :aria-pressed="!fieldConfig.visible"
      :aria-label="getText('hideField')"
      @click="$emit('update:fields-config-map', {[field.meta.label]: {...fieldConfig, visible: !fieldConfig.visible}})"
    >
      <component
        :is="fieldConfig.visible ? IconEye : IconEyeSlash"
        class="pointer-events-none"
      />
    </button>
  </div>
</template>

<script lang="ts" setup generic="Data extends DefaultData, QueryParams">
import type {FieldComponent, FieldConfig, ListField, ListFieldExport} from '../types'

import {ref} from 'vue'

import IconDrag from '@/assets/icons/IconDrag.svg?component'
import IconEye from '@/assets/icons/IconEye.svg?component'
import IconEyeSlash from '@/assets/icons/IconEyeSlash.svg?component'

import {getText} from '@/utils/texts'

const props = defineProps<{
  field: ListFieldExport<FieldComponent<Data, QueryParams>, ListField<Data, QueryParams>>
  fieldConfig: FieldConfig
  queryParams: QueryParams
  disabled?: boolean
  disabledDrag?: boolean
  order: number
}>()

const emit = defineEmits<{
  (e: 'update:fields-config-map', value: Record<string, FieldConfig>): void
  (e: 'drag:start', order: number): void
  (e: 'drag:enter', order: number): void
  (e: 'drag:end'): void
}>()

const isDraggable = ref(false)
const isDragging = ref(false)

const initDrag = () => {
  isDraggable.value = true
}

const startDrag = () => {
  isDragging.value = true

  emit('drag:start', props.order)
}

const endDrag = () => {
  isDraggable.value = false
  isDragging.value = false

  emit('drag:end')
}
</script>