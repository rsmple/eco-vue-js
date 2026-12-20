<template>
  <div
    v-if="$slots.header"
    class="w-list-header list:sticky list:left---left-inner list:w---width-inner"
  >
    <slot
      name="header"
      :count="count"
    />
  </div>

  <WButtonSelection
    :title="selectionTitle"
    :disable-message="bulkDisableMessage"
    :selected-count="selectionCountShown"
    :style="{zIndex: BASE_ZINDEX_DROPDOWN}"
    @clear:selection="$emit('reset:selection')"
  >
    <template
      v-if="bulk || action || !disableExport"
      #default="{disableMessage, cssClass, visibleCount}"
    >
      <template v-if="selectionCountShown === 0 && action">
        <template
          v-for="(item, index) in action"
          :key="index"
        >
          <component
            :is="item"
            :query-params="queryParams"
            :readonly="readonly"
            :class="[cssClass, {hidden: index >= visibleCount}]"
          />
        </template>
      </template>

      <template v-else-if="!isFilterIdle">
        <HeaderExport
          v-if="!disableExport"
          :fields="fieldsVisible"
          :query-params-getter="selectionCount === 0 ? () => queryParamsRequest : getQueryParamsBulk"
          :use-query-fn="useQueryFnExport ?? useQueryFn"
          :api-method="apiMethodExport"
          :file-name="exportFileName"
          :to-markdown="toMarkdown"
          :class="cssClass"
        />

        <template
          v-for="(item, index) in bulk"
          :key="index"
        >
          <component
            :is="item"
            :selection-count="selectionCount"
            :query-params-getter="getQueryParamsBulk"
            :disable-message="disableMessage"
            :readonly="readonly"
            :clear-selection="resetSelection"
            :class="[cssClass, {hidden: bulkOffset + index >= visibleCount}]"
            @clear:selected="$emit('reset:selection')"
          />
        </template>
      </template>
    </template>

    <template
      v-if="$slots.filter"
      #filter
    >
      <ListToolbarFilter>
        <slot name="filter" />
      </ListToolbarFilter>
    </template>

    <!-- The bulk actions that do not fit the bar, after the export. -->
    <template
      v-if="isFilterIdle && action?.length"
      #more="scope"
    >
      <template
        v-for="(item, index) in action"
        :key="index"
      >
        <component
          :is="item"
          v-if="index >= scope.visibleCount"
          :query-params="queryParams"
          :readonly="readonly"
        />
      </template>
    </template>

    <template
      v-else-if="bulk?.length && !(selectionCountShown === 0 && action) && !isFilterIdle"
      #more="scope"
    >
      <template
        v-for="(item, index) in bulk"
        :key="index"
      >
        <component
          :is="item"
          v-if="bulkOffset + index >= scope.visibleCount"
          :selection-count="selectionCount"
          :query-params-getter="getQueryParamsBulk"
          :disable-message="scope.disableMessage"
          :readonly="readonly"
          :clear-selection="resetSelection"
          @clear:selected="$emit('reset:selection')"
        />
      </template>
    </template>

    <template #settings="{isFilterShown}">
      <slot
        v-if="$slots.selection"
        name="selection"
      />

      <div
        v-else
        class="flex"
        :class="isFilterShown && action?.length ? 'border-l border-solid border-line' : undefined"
      >
        <WButtonSelectionAction
          v-if="allowSelect"
          :icon="markRaw(IconRange)"
          :active="isShift"
          :aria-pressed="isShift"
          :tooltip-text="getText('selectRange')"
          class="border-solid border-line last-not:border-r"
          @click="$emit('set:is-selecting')"
        >
          <template #tooltip>
            <div class="grid grid-cols-[1fr_auto] gap-4">
              <div>
                {{ getText('selectRange') }}
              </div>

              <div class="whitespace-nowrap text-description">
                <IconShift class="mt-[-0.25em] inline square-4" /> Shift
              </div>
            </div>
          </template>
        </WButtonSelectionAction>

        <WButtonSelectionAction
          v-if="!noRefetch"
          :icon="markRaw(IconRefresh)"
          :loading="isRefetchingAll"
          :active="isRefetchingAll"
          :tooltip-text="getText('refetch')"
          class="border-solid border-line last-not:border-r"
          @click="refetchAll"
        />

        <HeaderSort
          v-if="!noOrdering"
          :ordering="ordering"
          :fields="fieldsVisible"
          :query-params="queryParams"
          class="border-solid border-line last-not:border-r"
          @update:ordering="$emit('update:ordering', $event)"
        />

        <HeaderSettings
          v-if="!noHeaderSettings"
          :field-config-map="fieldConfigMap"
          :mode="mode"
          :fields="fieldsVisible"
          :query-params="queryParams"
          :has-saved="hasSaved"
          :mobile="mobile"
          :no-mode="noMode ?? false"
          @click:reset="$emit('click:reset')"
          @update:mode="$emit('update:mode', $event)"
          @update:field-config-map="$emit('update:field-config-map', $event)"
        />
      </div>
    </template>
  </WButtonSelection>

  <WListHeader
    v-if="!card"
    class="sm-not:hidden"
    :allow-select="allowSelect"
    :select-only="selectOnly"
    :tooltip-text="selectAllTextGetter(selectAllValue !== true, totalCount ?? 0)"
    :hide-more="!menu && !toMarkdown"

    :count="totalCount"
    :selection="selectAllValue"
    :columns="fieldTracks"
    :columns-min="fieldTracksMin"
    @toggle:selection="$emit('toggle:selection', $event)"
    @update:header="updateHeader"
  >
    <template #default>
      <HeaderFieldNested :fields="fieldsSorted">
        <template #default="{field}">
          <WListHeaderItem
            :title="typeof field.meta.title === 'string' ? field.meta.title : field.meta.title(queryParams)"
            :field="typeof field.meta.field === 'string' ? field.meta.field : (field.meta.field?.(queryParams) as keyof Data)"
            :ordering="ordering"
            :disabled="noOrdering"
            :allow-resize="field.meta.allowResize"
            :item-class="field.meta.cssClassHeader"
            :style-value="stylesSticky[field.meta.label]"
            :class="{
              'sticky z-1 bg-inherit': !card && fieldConfigMap[field.meta.label]?.sticky,
            }"
            @update:width="$emit('update:width', field.meta.label, $event)"
            @save:width="$emit('save:width')"
            @update:ordering="$emit('update:ordering', $event)"
          >
            <template
              v-if="field.meta.header"
              #actions
            >
              <component
                :is="field.meta.header"
                :options="fieldConfigMap[field.meta.label]?.options ?? {}"
                @update:options="$emit('update:options', field.meta.label, $event)"
              />
            </template>
          </WListHeaderItem>
        </template>
      </HeaderFieldNested>
    </template>
  </WListHeader>
</template>

<script lang="ts" setup generic="Data extends DefaultData, QueryParams">
import type {ActionComponent, BulkComponent, FieldConfig, FieldOptions, ListFields, MenuComponent} from '../types'
import type {ExportFormat} from '@/components/Modal/types'
import type {OrderItem} from '@/utils/order'
import type {ListMode} from '@/utils/utils'

import {computed, markRaw} from 'vue'

import WButtonSelection from '@/components/Button/WButtonSelection.vue'
import WButtonSelectionAction from '@/components/Button/WButtonSelectionAction.vue'

import IconRange from '@/assets/icons/IconRange.svg?component'
import IconRefresh from '@/assets/icons/IconRefresh.svg?component'
import IconShift from '@/assets/icons/IconShift.svg?component'

import {getText} from '@/utils/texts'
import {BASE_ZINDEX_DROPDOWN} from '@/utils/utils'

import HeaderExport from './HeaderExport.vue'
import HeaderFieldNested from './HeaderFieldNested.vue'
import HeaderSettings from './HeaderSettings.vue'
import HeaderSort from './HeaderSort.vue'
import ListToolbarFilter from './ListToolbarFilter.vue'

import WListHeader from '../WListHeader.vue'
import WListHeaderItem from '../WListHeaderItem.vue'

const props = defineProps<{
  /** The count discovered by the list itself - what the `header` slot receives. */
  count: number | undefined
  /** The consumer-supplied count when there is one, falling back to `count`. */
  totalCount: number | undefined
  selectionTitle: string | ((count: number) => string)
  bulkDisableMessage: string | undefined
  selectionCount: number
  selectAllValue: boolean | null
  selectAllTextGetter: (isUnselect: boolean, count: number) => string
  isShift: boolean
  allowSelect: boolean
  selectOnly: boolean | undefined
  readonly: boolean

  queryParams: QueryParams
  queryParamsRequest: QueryParams
  useQueryFn: UseQueryDefault<PaginatedResponse<Data>, QueryParams>
  useQueryFnExport: UseQueryDefault<PaginatedResponse<Data>, QueryParams> | undefined
  apiMethodExport: ((queryParams: QueryParams, format: ExportFormat) => Promise<Data[]>) | undefined
  exportFileName: string | undefined
  getQueryParamsBulk: () => QueryParams
  toMarkdown: ((data: Data, index: number) => string) | undefined

  bulk: BulkComponent<QueryParams>[] | undefined
  action: ActionComponent<QueryParams>[] | undefined
  menu: MenuComponent<Data>[] | undefined

  fieldsVisible: ListFields<Data, QueryParams>
  fieldsFiltered: ListFields<Data, QueryParams>
  fieldsSorted: ListFields<Data, QueryParams>
  fieldConfigMap: Record<string, FieldConfig>
  fieldTracks: string
  fieldTracksMin: string
  stylesSticky: Record<string, {left: string, right: string}>
  ordering: OrderItem<keyof Data>[]
  mode: ListMode

  card: boolean
  mobile: boolean
  hasSaved: boolean
  noRefetch: boolean | undefined
  noOrdering: boolean | undefined
  noHeaderSettings: boolean | undefined
  noMode: boolean | undefined
  disableExport: boolean | undefined

  isRefetchingAll: boolean | undefined
  refetchAll: (() => void) | undefined
  updateHeader: (() => void) | undefined
}>()

const emit = defineEmits<{
  (e: 'reset:selection'): void
  (e: 'toggle:selection', value: boolean): void
  (e: 'set:is-selecting'): void
  (e: 'update:ordering', value: OrderItem<keyof Data>[]): void
  (e: 'update:mode', value: ListMode): void
  (e: 'update:field-config-map', value: Record<string, FieldConfig>): void
  (e: 'update:width', label: string, value: number): void
  (e: 'save:width'): void
  (e: 'update:options', label: string, value: FieldOptions): void
  (e: 'click:reset'): void
}>()

const slots = defineSlots<{
  header?: (props: {count: number | undefined}) => void
  filter?: () => void
  selection?: () => void
}>()

const hasSelectionActions = computed(() => !!props.bulk?.length || !props.disableExport)

const selectionCountShown = computed(() => hasSelectionActions.value ? props.selectionCount : 0)

const isFilterIdle = computed(() => !!slots.filter && selectionCountShown.value === 0)

// The export comes first in the bar, so the bulk actions start after it.
const bulkOffset = computed(() => props.disableExport ? 0 : 1)

// A bulk action in the More menu unmounts once its confirm takes the menu's place, so its own emits no longer arrive.
const resetSelection = () => emit('reset:selection')
</script>
