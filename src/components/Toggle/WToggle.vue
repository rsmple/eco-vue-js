<template>
  <div
    :class="{
      'mt-1 mb-4': !noMargin,
      [typeof $attrs.class === 'string' ? $attrs.class : '']: true,
    }"
  >
    <button
      class="isolate grid w-full items-center text-start w-ripple-trigger focus:outline-none"
      :class="{
        'cursor-not-allowed': isDisabled && !isSkeleton,
        'opacity-50': isDisabled || isSkeleton,
        'cursor-progress': loading || isSkeleton,
        'cursor-pointer': !isReadonly && !loading && !isDisabled && !isSkeleton,
        'cursor-auto select-text': isReadonly,
        'select-none': !isReadonly,
        'grid-cols-[1fr_auto]': (title || $slots.title) && !rightLabel,
        'grid-cols-[auto_1fr]': (title || $slots.title) && rightLabel,
        'gap-4': title || $slots.title,
        'justify-center': center,
      }"
      :disabled="isDisabled || isReadonly || isSkeleton"
      role="switch"
      :aria-checked="value === null ? 'mixed' : value"
      :aria-disabled="isDisabled || isSkeleton"
      :aria-readonly="isReadonly"
      @click="updateModelValue"
    >
      <div
        v-if="title || $slots.title"
        class="font-semibold text-accent"
        :class="{
          'order-1': rightLabel,
          'text-xs': small,
          'text-base': !small,
        }"
      >
        <slot name="title">
          {{ title }}
        </slot>
      </div>

      <div class="h---w-input-height py-0.75">
        <div
          class="h-full width-[calc(var(--w-input-height)+0.5rem)] rounded-full bg-size-[200%_auto] bg-right p-0.75"
          :class="{
            'bg-track': !value || loading,
            [semanticTypeBackgroundMap[SemanticType.PRIMARY]]: value && !loading,
          }"
        >
          <div class="relative grid size-full grid-cols-3">
            <div
              class="absolute z-10 flex aspect-square h-full items-center justify-center rounded-full bg-(--w-toggle-caret,#ffffff) text-tone scheme-light shadow-md tone-primary motion-safe:transition-[right]"
              :class="{
                'right-[calc(100%-(var(--w-input-height)-0.75rem))]': value === false,
                'right-[calc(50%-(var(--w-input-height)-0.75rem)/2)]': value === null,
                'right-0': value === true,
                'w-ripple w-ripple-hover': !isDisabled && !isReadonly && !isSkeleton,
              }"
            >
              <WSpinner
                v-if="loading"
                class="square-5 text-description"
              />

              <component
                :is="icon"
                v-else-if="icon"
                class="square-4"
              />
            </div>
          </div>
        </div>
      </div>
    </button>

    <div
      v-if="description"
      class="text-xs font-normal wrap-break-word whitespace-pre-wrap text-description"
    >
      {{ description }}
    </div>
  </div>
</template>

<script lang="ts" setup generic="Value extends boolean | null = boolean">
import type {ToggleProps} from './types'

import {computed} from 'vue'

import WSpinner from '@/components/Spinner/WSpinner.vue'

import {Notify} from '@/utils/Notify'
import {SemanticType, useSemanticTypeBackgroundMap} from '@/utils/SemanticType'
import {getText} from '@/utils/texts'
import {useComponentStates} from '@/utils/useComponentStates'

defineOptions({inheritAttrs: false})

const props = withDefaults(
  defineProps<ToggleProps<Value>>(),
  {
    description: undefined,
    title: undefined,
    intermediate: false as unknown as undefined,
    readonly: undefined,
    disabled: undefined,
    skeleton: undefined,
  },
)

const emit = defineEmits<{
  /** The new state, after `negate` is applied and `validate` passes. */
  (e: 'update:model-value', value: Value): void
}>()

defineSlots<{
  /** Replaces the `title` text. */
  title?: () => void
}>()

const {isReadonly, isDisabled, isSkeleton} = useComponentStates(props)

const semanticTypeBackgroundMap = useSemanticTypeBackgroundMap()

const value = computed<boolean | null>({
  get: () => {
    if (props.modelValue === null) return null

    if (props.negate) return !props.modelValue

    return props.modelValue
  },
  set: value => {
    if (isDisabled.value || props.loading || isReadonly.value) return

    const newValue = (value === null ? null : props.negate ? !value : value) as Value

    const errorMessage = Array.isArray(props.validate)
      ? props.validate.map(item => item(newValue)).filter(item => item).join(', ')
      : props.validate?.(newValue)

    if (errorMessage) {
      Notify.warn({
        title: getText('error'),
        caption: errorMessage,
      })

      return
    }

    emit('update:model-value', newValue)
  },
})

const updateModelValue = () => {
  if (props.intermediate) {
    value.value = value.value === null ? true : value.value === false ? null : false
  } else {
    value.value = !value.value
  }
}
</script>
