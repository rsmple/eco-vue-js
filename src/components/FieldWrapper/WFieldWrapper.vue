<template>
  <div
    class="group/field relative"
    v-bind="
      allowDropFile ? {
        style: $attrs.style as StyleValue,
        onDragover,
        onDragleave,
        onDrop,
      } : {
        style: $attrs.style as StyleValue,
      }"
    :class="[$attrs.class, {
      'mb-4.5': !noMargin && !embedded && !subgrid,
      'col-span-full grid grid-cols-subgrid': subgrid,
    }]"
    @click="$emit('click', $event)"
  >
    <label
      v-if="!hideTitle && !embedded && !seamless && (title || $slots.title)"
      :id="`${id}-label`"
      :for="noLabelFor ? undefined : id"
      class="relative block text-xs leading-loose font-semibold text-accent"
      :class="{
        'cursor-not-allowed opacity-50': isDisabled && !isReadonly && !isSkeleton,
        'col-start-1': subgrid,
      }"
      @mousedown="focused ? downed = true : undefined"
      @click="downed ? $event.preventDefault() : noLabelFor && focusById(); downed = false"
    >
      <template v-if="!isSkeleton">
        <slot name="title">
          <template v-if="titleIcon"><component
            :is="titleIcon"
            class="mt-[-0.25em] inline square-[1.25em]"
          />&nbsp;</template>{{ title }}
        </slot>

        <span
          v-if="required"
          class="text-tone tone-negative"
        >
          *
        </span>

        <FilterButton
          v-if="filterField && encodedQueryParam"
          :filter-field="filterField"
          :encoded-query-param="encodedQueryParam"
          class="absolute top-0.5 ml-2"
        />
      </template>

      <WSkeleton v-else />
    </label>

    <slot name="subtitle" />

    <div
      ref="field"
      class="grid"
      :class="{
        'pr-7': !title && !$slots.title && filterField,
        'col-start-2 -col-end-1 row-start-1 -row-end-3 grid-cols-subgrid': subgrid,
        'grid-cols-[1fr_auto]': !subgrid,
        // Inset like a menu's options. A frame that pads its content, such as a filter's dropdown, gives part of it.
        'px-[max(0px,calc(--spacing(3)-var(--w-frame-padding,0px)))]': embedded,
      }"
    >
      <div
        v-if="!isSkeleton"
        class="relative grid w-has-changes-color-info dark:w-has-changes-color-info-dark"
        :class="{
          'focus-within-not:w-has-changes-color-negative dark:focus-within-not:w-has-changes-color-negative-dark': errorMessage,
          'col-span-full grid-cols-subgrid': subgrid,
          'grid-cols-1': !subgrid,
        }"
      >
        <slot
          v-bind="{id, setFocused, focused, isDragover}"
          name="field"
        >
          <div
            class="flex min-h-(--w-input-height,2.75rem) items-center font-normal"
            :class="{
              'font-mono': mono,
              'border-t border-solid border-line': title || $slots.title,
            }"
          >
            <slot v-bind="{id, setFocused, focused, isDragover}">
              {{ typeof modelValue === 'number' ? numberFormatter.format(modelValue) : modelValue === null ? getText('notAvailable') : modelValue }}
            </slot>

            <WButtonCopy
              v-if="allowCopy && modelValue"
              :value="`${modelValue}`"
              class="pointer-events-auto ml-2"
            />
          </div>
        </slot>

        <span
          v-if="hasChanges"
          class="absolute top-0 right-0 square-2 rounded-full bg-(--has-changes-bg)"
        />

        <div
          v-if="message"
          v-show="isMessageShown"
          class="absolute right-0 my-0.5 bg-surface text-xs font-normal whitespace-nowrap text-description"
          :class="topText ? 'bottom-full' : 'top-full'"
        >
          {{ message }}
        </div>

        <div
          v-else-if="errorMessage"
          :id="`${id}-error`"
          class="mt-0.5 text-xs font-normal text-tone tone-negative"
          :class="errorInFlow && !topText ? 'text-start' : [
            'bg-surface absolute',
            !leftError || topText ? 'right-0 text-end' : 'left-0 text-start',
            topText ? 'bottom-full' : 'top-full',
          ]"
        >
          {{ errorMessage }}
        </div>

        <div
          v-else-if="maxLength !== undefined && focused"
          class="absolute right-0 mt-0.5 bg-surface text-xs font-normal whitespace-nowrap text-description"
          :class="topText ? 'bottom-full' : 'top-full'"
        >
          {{ numberFormatter.format(`${typeof modelValue === 'number' ? modelValue : (modelValue || '')}`.length) }} / {{ numberFormatter.format(maxLength) }}
        </div>
      </div>

      <WSkeleton
        v-else
        class="w-skeleton-h-(--w-input-height,2.75rem) w-skeleton-rounded-(--w-input-rounded,0.75rem) w-skeleton-w-full"
      />

      <div
        v-if="$slots.right"
        ref="rightContainer"
        class="flex gap-4 pl-4 sm-not:flex-col"
      >
        <slot name="right" />
      </div>

      <template v-if="!title && !$slots.title && filterField">
        <FilterButton
          :filter-field="filterField"
          :encoded-query-param="encodedQueryParam"
          :skeleton="isSkeleton"
          class="pointer-events-auto absolute right-0 self-center"
        />
      </template>
    </div>

    <slot name="bottom" />

    <div
      v-if="description"
      class="col-start-1 text-xs font-normal text-pretty wrap-break-word whitespace-pre-wrap text-description"
      :class="{
        'opacity-50': isDisabled && !isReadonly && !isSkeleton,
        'pt-4': !subgrid,
      }"
    >
      <WSkeleton v-if="isSkeleton" />

      <template v-else>
        {{ description }}
      </template>
    </div>

    <WTooltip
      v-if="tooltipText && !isSkeleton && !isReadonly"
      :text="tooltipText"
    />
  </div>
</template>

<script lang="ts" setup>
import type {FieldWrapperProps} from './types'

import {type StyleValue, type VNode, computed, inject, onBeforeUnmount, ref, useId, useTemplateRef, watch} from 'vue'

import WButtonCopy from '@/components/Button/WButtonCopy.vue'
import WSkeleton from '@/components/Skeleton/WSkeleton.vue'
import WTooltip from '@/components/Tooltip/WTooltip.vue'

import {encodeQueryParam} from '@/utils/api'
import {getText} from '@/utils/texts'
import {useComponentStates} from '@/utils/useComponentStates'
import {numberFormatter} from '@/utils/utils'

import FilterButton from './components/FilterButton.vue'
import {wFieldSetShowMessage} from './use/useFieldSaved'

defineOptions({inheritAttrs: false})

const props = withDefaults(
  defineProps<FieldWrapperProps & {
    /** Renders the title without `for`, for a field that is not a form control, such as a contenteditable — clicking the title still focuses the field. */
    noLabelFor?: boolean
  }>(),
  {
    readonly: undefined,
    disabled: undefined,
    skeleton: undefined,
  },
)

const emit = defineEmits<{
  /** The field was clicked. */
  (e: 'click', value: MouseEvent): void
  /** Items were dropped onto the field, with `allowDropFile`. */
  (e: 'drop', value: DataTransferItemList): void
}>()

const {isReadonly, isDisabled, isSkeleton} = useComponentStates(props)

const id = useId()

const downed = ref(false)

const focusById = (): void => document.getElementById(id)?.focus()

const fieldRef = useTemplateRef<HTMLDivElement>('field')

const getFieldEl = (): HTMLDivElement | null => fieldRef.value

const focused = ref(false)

const message = ref<string | null>(null)
const isMessageShown = ref(true)

const encodedQueryParam = props.filterField !== undefined
  ? computed(() => encodeQueryParam(props.filterValue === undefined ? props.modelValue : props.filterValue))
  : undefined

const setFocused = (value: boolean): void => {
  focused.value = value
}

let timeout: ReturnType<typeof setTimeout> | null = null

const resetMessage = () => {
  message.value = null
  isMessageShown.value = true

  if (timeout) {
    clearTimeout(timeout)
    timeout = null
  }
}

const showMessage = (value: string, durationMs: number = 2000) => {
  if (timeout) clearTimeout(timeout)

  if (message.value && isMessageShown.value) {
    isMessageShown.value = false

    timeout = setTimeout(() => showMessage(value, durationMs), 100)
  } else {
    message.value = value
    isMessageShown.value = true

    timeout = setTimeout(resetMessage, durationMs)
  }
}

watch(() => props.errorMessage, value => {
  if (value) resetMessage()
})

const setShowMessageInjected = inject(wFieldSetShowMessage, null)

setShowMessageInjected?.(showMessage)

const isDragover = ref(false)

const onDragover = (): void => {
  isDragover.value = true
}

const onDragleave = (): void => {
  isDragover.value = false
}

const onDrop = (event: DragEvent): void => {
  const list = event.dataTransfer?.items

  if (list) emit('drop', list)
}

onBeforeUnmount(() => {
  setShowMessageInjected?.(null)
  resetMessage()
})

defineExpose({
  getFieldEl,
  showMessage,
})

defineSlots<{
  /** Replaces the `title` text. */
  title?: () => VNode[]
  /** Content between the title and the field. */
  subtitle: () => VNode[]
  /** Content to the right of the field. */
  right?: () => VNode[]
  /** Content between the field and the description. */
  bottom: () => VNode[]
  /** The whole field, replacing the value row — for a control of your own. `id` labels it, and `setFocused` shows the length counter while it is focused. */
  field: (props: {id: string, focused: boolean, setFocused: (value: boolean) => void, isDragover: boolean}) => VNode[]
  /** Content of the value row, replacing the formatted `modelValue`. The copy button stays after it. */
  default: (props: {id: string, focused: boolean, setFocused: (value: boolean) => void, isDragover: boolean}) => VNode[]
}>()
</script>
