<template>
  <button
    ref="element"
    v-bind="{class: $attrs.class, style: $attrs.style as StyleValue}"
    class="w-hover-circle-trigger flex gap-2 w-ripple-trigger outline-none select-none w-hover-circle-opacity-8"
    :class="{
      'cursor-progress': loading || isSkeleton,
      'cursor-not-allowed opacity-70': isDisabled || isSkeleton,
      'cursor-pointer': !isDisabled && !loading && !isReadonly && !isSkeleton,
      'cursor-auto': isReadonly,
      'pt-1 pb-4': title && !noMargin,
      'items-start': alignTop,
      'items-center': !alignTop,
    }"
    :role="radio ? 'radio' : 'checkbox'"
    :aria-checked="modelValue === null ? 'mixed' : modelValue"
    :aria-disabled="isDisabled || isSkeleton"
    :aria-readonly="isReadonly"
    :aria-label="title || $slots.default ? undefined : label ?? tooltipText"
    @click="toggle"
    @mousedown="$emit('mousedown', $event)"
  >
    <div
      class="relative isolate flex square-[1.5em] items-center justify-center border border-solid bg-surface [font-size:var(--w-checkbox-size)]"
      :class="{
        'text-tone-on': modelValue && !isDisabled && !isSkeleton,
        'text-tone tone-primary': !modelValue && !isDisabled && !isSkeleton,
        'text-subtle': !modelValue && isDisabled && !isSkeleton,
        'w-hover-circle w-ripple w-ripple-border before:text-accent after:text-accent': !isDisabled && !isReadonly && !isSkeleton,
        'rounded-full': radio,
        'rounded-md': !radio,
        'border-line': isDisabled || isSkeleton,
        'border-tone-fill tone-primary [.w-hover-checked:hover_&]:text-tone-on': !isDisabled && !isSkeleton,
      }"
      @keypress.enter.stop.prevent="toggle"
    >
      <Transition
        enter-active-class="motion-safe:transition-[scale,opacity]"
        leave-active-class="motion-safe:transition-[scale,opacity]"
        :enter-from-class="radio ? 'opacity-0 scale-25!' : 'opacity-0 scale-50!'"
        :leave-to-class="radio ? 'opacity-0 scale-25!' : 'opacity-0 scale-50!'"
        :css="!lessTransitions"
      >
        <div
          v-show="modelValue !== false && !loading"
          class="absolute -z-10 square-full"
          :class="{
            'scale-33 rounded-full': radio && intermediate && modelValue === null,
            'scale-66 rounded-[calc(0.25rem+1px)]': !radio && intermediate && modelValue === null,
            'scale-66 rounded-full': radio && !(intermediate && modelValue === null),
            'rounded-[calc(0.25rem+1px)]': !radio && !(intermediate && modelValue === null),
            'bg-tone-fill tone-primary [.w-hover-checked:hover_&]:block!': !isDisabled && !isSkeleton,
            'bg-track': isDisabled || isSkeleton,
            'motion-safe:transition-[scale,opacity]': !lessTransitions,
          }"
        />
      </Transition>

      <WSpinner
        v-if="loading"
        class="square-[1em] text-tone tone-primary"
      />

      <template v-else-if="icon">
        <component
          :is="icon"
          class="square-[1em]"
        />
      </template>

      <IconCheck
        v-else-if="!radio"
        v-show="modelValue"
        class="square-[1em]"
        :class="{
          '[.w-hover-checked:hover_&]:block!': !isDisabled && !isSkeleton,
        }"
      />

      <WTooltip
        v-if="tooltipText && !isSkeleton"
        :text="tooltipText"
        :trigger="(elementRef as HTMLButtonElement)"
        no-touch
        class="pointer-events-none"
      />
    </div>

    <div
      v-if="$slots.default || title"
      class="flex items-center gap-1 text-accent"
    >
      <slot>
        {{ title }}
      </slot>
    </div>
  </button>
</template>

<script lang="ts" setup>
import type {CheckboxProps} from './types'

import {type StyleValue, useTemplateRef} from 'vue'

import WSpinner from '@/components/Spinner/WSpinner.vue'
import WTooltip from '@/components/Tooltip/WTooltip.vue'

import IconCheck from '@/assets/icons/IconCheck.svg?component'

import {useComponentStates} from '@/utils/useComponentStates'

defineOptions({inheritAttrs: false})

const props = withDefaults(
  defineProps<CheckboxProps>(),
  {
    readonly: undefined,
    disabled: undefined,
    skeleton: undefined,
  },
)

const {isReadonly, isDisabled, isSkeleton} = useComponentStates(props)

const emit = defineEmits<{
  /** The opposite of the current state — a `null` model becomes `true`. */
  (e: 'update:model-value', value: boolean): void
  /** Mouse down on the checkbox. */
  (e: 'mousedown', value: MouseEvent): void
}>()

defineSlots<{
  /** Label next to the box. Replaces `title`. */
  default?: () => void
}>()

const elementRef = useTemplateRef('element')

const toggle = (): void => {
  if (isDisabled.value || isReadonly.value || props.loading || isSkeleton.value) return

  emit('update:model-value', !props.modelValue)
}
</script>
