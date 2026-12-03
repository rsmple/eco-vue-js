<template>
  <WDropdownAdaptive
    :is-open="isOpen"
    close-on-click
    @close="isOpen = false"
  >
    <template #toggle>
      <WButtonSelectionAction
        :icon="markRaw(IconExport)"
        :active="isOpen"
        :title="getText('export')"
        :aria-expanded="isOpen"
        @click="isOpen = !isOpen"
      />
    </template>

    <template #header>
      {{ getText('export') }}
    </template>

    <template #content>
      <WMenuItem @click="exportAs('csv')">
        <div class="flex flex-col">
          <span>{{ getText('exportCsv') }}</span>

          <span class="text-xs font-normal text-description">{{ getText('exportCsvCaption') }}</span>
        </div>
      </WMenuItem>

      <WMenuItem @click="exportAs('json')">
        <div class="flex flex-col">
          <span>{{ getText('exportJson') }}</span>

          <span class="text-xs font-normal text-description">{{ getText('exportJsonCaption') }}</span>
        </div>
      </WMenuItem>

      <WMenuItem
        v-if="toMarkdown"
        @click="exportAs('md')"
      >
        <div class="flex flex-col">
          <span>{{ getText('exportMarkdown') }}</span>

          <span class="text-xs font-normal text-description">{{ getText('exportMarkdownCaption') }}</span>
        </div>
      </WMenuItem>
    </template>
  </WDropdownAdaptive>
</template>

<script lang="ts" setup generic="Data extends DefaultData, QueryParams">
import type {ListFields} from '../types'
import type {ExportFormat, ModalExportProps} from '@/components/Modal/types'

import {defineAsyncComponent, markRaw, ref} from 'vue'

import WButtonSelectionAction from '@/components/Button/WButtonSelectionAction.vue'
import WDropdownAdaptive from '@/components/DropdownMenu/WDropdownAdaptive.vue'
import WMenuItem from '@/components/MenuItem/WMenuItem.vue'

import IconExport from '@/assets/icons/IconExport.svg?component'

import {Modal} from '@/utils/Modal'
import {getText} from '@/utils/texts'

import {buildExportColumns} from '../use/useExportColumns'

const WModalExport = defineAsyncComponent(() => import('@/components/Modal/WModalExport.vue'))

const props = defineProps<{
  fields: ListFields<Data, QueryParams>
  queryParamsGetter: () => QueryParams
  useQueryFn: UseQueryDefault<PaginatedResponse<Data>, QueryParams>
  apiMethod: ((queryParams: QueryParams, format: ExportFormat) => Promise<Data[]>) | undefined
  fileName: string | undefined
  toMarkdown: ((item: Data, index: number) => string) | undefined
}>()

const isOpen = ref(false)

const exportAs = (format: ExportFormat) => {
  isOpen.value = false

  const modalProps: ModalExportProps<Data, QueryParams> = {
    fileName: props.fileName,
    format,
    useQueryFn: props.apiMethod ? undefined : props.useQueryFn,
    apiMethod: props.apiMethod,
    initQueryParams: props.queryParamsGetter(),
  }

  if (format === 'csv') {
    const {header, prepare} = buildExportColumns(props.fields, modalProps.initQueryParams!)
    modalProps.header = header
    modalProps.prepare = prepare
  } else if (format === 'md') {
    modalProps.toMarkdown = props.toMarkdown
  }

  Modal.add<ModalExportProps<Data, QueryParams>>(markRaw(WModalExport), modalProps)
}
</script>
