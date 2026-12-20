<template>
  <WDragContainer
    :list="sortFields(fields, fieldConfigMap)"
    :disabled="disabled"
    @update:list="$emit('update:list', $event as ListFields<Data, QueryParams>)"
  >
    <template #default="{item, container, dragging, initDrag}">
      <div
        v-if="'fields' in item.meta" 
        :style="container.style"
        class="relative isolate"
      >
        <div
          v-if="dragging"
          v-bind="container"
          class="absolute inset-x-0 top-0 z-10 h-7"
        />

        <HeaderSettingsList
          :fields="(item.meta.fields as ListFields<Data, QueryParams>)"
          :field-config-map="fieldConfigMap"
          :query-params="queryParams"
          :disabled="disabled"
          :style="container.style"
          nested
          @update:list="$emit('update:list', $event)"
          @update:field-config-map="$emit('update:field-config-map', $event)"
        />
      </div>

      <div
        v-else-if="'label' in item.meta"
        class="grid grid-cols-[1.75rem_1fr_2.25rem_2.25rem] select-none"
        v-bind="container"
      >
        <button
          v-if="!disabled"
          class="w-ripple relative flex cursor-grab items-center justify-center w-ripple-hover active:cursor-grabbing"
          :aria-label="getText('reorderField')"
          @mousedown="initDrag"
        >
          <IconDrag class="rotate-90" />
        </button>

        <div class="col-start-2 self-center truncate px-2 py-1 font-semibold">
          {{ typeof item.meta.title === 'string' ? item.meta.title : item.meta.title(queryParams) }}
        </div>

        <button
          class="group w-ripple relative flex items-center justify-center w-ripple-hover"
          :aria-pressed="!fieldConfigMap[item.meta.label]?.visible"
          :aria-label="getText('hideField')"
          @click="$emit('update:field-config-map', {[item.meta.label]: {...fieldConfigMap[item.meta.label]!, visible: !fieldConfigMap[item.meta.label]?.visible}})"
        >
          <component
            :is="fieldConfigMap[item.meta.label]?.visible ? IconEye : IconEyeSlash"
            class="pointer-events-none"
            :class="{
              'opacity-20 group-hover:opacity-50': fieldConfigMap[item.meta.label]?.visible,
            }"
          />
        </button>

        <button
          v-if="!nested"
          class="group w-ripple relative flex items-center justify-center w-ripple-hover"
          :aria-pressed="fieldConfigMap[item.meta.label]?.sticky"
          :aria-label="getText('pinColumn')"
          @click="$emit('update:field-config-map', {[item.meta.label]: {...fieldConfigMap[item.meta.label]!, sticky: !fieldConfigMap[item.meta.label]?.sticky}})"
        >
          <component
            :is="fieldConfigMap[item.meta.label]?.sticky ? IconLock : IconLockOff"
            class="pointer-events-none"
            :class="{
              'opacity-20 group-hover:opacity-50': !fieldConfigMap[item.meta.label]?.sticky,
            }"
          />
        </button>

        <div
          v-if="item.meta.header && fieldConfigMap[item.meta.label]?.visible"
          class="col-span-3 col-start-2 flex px-2 pb-1"
        >
          <component
            :is="item.meta.header"
            :options="fieldConfigMap[item.meta.label]?.options ?? {}"
            @update:options="$emit('update:field-config-map', {[item.meta.label]: {...fieldConfigMap[item.meta.label]!, options: $event}})"
          />
        </div>
      </div>
    </template>
  </WDragContainer>
</template>

<script lang="ts" setup generic="Data extends DefaultData, QueryParams">
import type {FieldConfig, ListFields} from '../types'

import WDragContainer from '@/components/DragContainer/WDragContainer.vue'

import IconDrag from '@/assets/icons/IconDrag.svg?component'
import IconEye from '@/assets/icons/IconEye.svg?component'
import IconEyeSlash from '@/assets/icons/IconEyeSlash.svg?component'
import IconLock from '@/assets/icons/IconLock.svg?component'
import IconLockOff from '@/assets/icons/IconLockOff.svg?component'

import {getText} from '@/utils/texts'

import {sortFields} from '../use/useListConfig'

defineProps<{
  fields: ListFields<Data, QueryParams>
  fieldConfigMap: Record<string, FieldConfig>
  queryParams: QueryParams
  disabled?: boolean
  nested?: boolean
}>()

defineEmits<{
  (e: 'update:list', value: ListFields<Data, QueryParams>): void
  (e: 'update:field-config-map', value: Record<string, FieldConfig>): void
}>()
</script>