<template>
  <component
    :is="static ? InputSuggestStatic : embedded ? InputSuggestEmbedded : WDropdownAdaptive"
    v-bind="isStatic ? undefined : {
      isOpen,
      parentElement: parentEl,
      horizontalAlign,
      frameClass: `w-dropdown-frame max-h-80 ${dropdownClass}`,
      onClose: dismiss,
    }"
  >
    <template #toggle="toggleScope">
      <WInput
        :ref="toggleScope?.unclickable === false ? 'inputCopy' : 'input'"
        v-bind="{
          ...props,
          ...$attrs,
          clearValue: getClearValue(),
          title: toggleScope?.unclickable === false ? mobileTitle ?? title : title,
          unclickable: toggleScope?.unclickable,
          description: toggleScope?.unclickable === false ? undefined : description,
          seamless: toggleScope?.unclickable === false ? false : props.seamless,
          placeholder: toggleScope.unclickable && isOpen ? undefined : props.placeholder,
          topText: topText || (isOpen && !toggleScope?.isTop),
          autofocus: autofocus ?? embedded,
          embedded: false,
          hideTitle: hideTitle || embedded,
          noMargin: noMargin || embedded,
        }"
        :class="{
          'cursor-pointer': !isDisabled && !isReadonly,
          'cursor-not-allowed': isDisabled && !isReadonly,
        }"
        @update:model-value="!loading && $emit('update:model-value', $event as EmitType)"

        @keypress:enter="$emit('keypress:enter', $event)"
        @keypress:up="$emit('keypress:up', $event)"
        @keypress:down="$emit('keypress:down', $event)"
        @keypress:delete="$emit('keypress:delete', $event)"

        @focus="open(); !toggleScope?.unclickable && $emit('focus', $event); focused = true"
        @blur="!isMobile && !persist && close(); !toggleScope?.unclickable && $emit('blur', $event); focused = false"

        @click="(!isMobile || toggleScope?.unclickable) && open()"
        @click:clear="$emit('click:clear'); closeOnClear && close()"
      >
        <template
          v-if="$slots.title"
          #title
        >
          <slot name="title" />
        </template>

        <template
          v-if="$slots.subtitle"
          #subtitle
        >
          <slot name="subtitle" />
        </template>

        <template
          v-if="$slots.toolbar"
          #toolbar="scope"
        >
          <slot
            name="toolbar"
            v-bind="scope"
          />
        </template>

        <template #prefix>
          <slot
            name="prefix"
            :unclickable="toggleScope?.unclickable"
          />
        </template>

        <template
          v-if="$slots.before"
          #before="scope"
        >
          <slot
            name="before"
            v-bind="scope"
          />
        </template>

        <template
          v-if="$slots.bottom || (static && $slots.content)"
          #bottom
        >
          <template v-if="static">
            <div class="pb-4" />
            <slot
              name="content"
              v-bind="{focused, focus, blur}"
            />
          </template>
          <slot name="bottom" />
        </template>

        <template
          v-if="!isReadonly && !hideToggle && !isStatic"
          #suffix
        >
          <WButtonInputAction
            :label="getText('showSuggest')"
            :expanded="isOpen"
            :disabled="isDisabled"
            @click="isOpen ? toggleScope.unclickable === false ? close() : blur() : focus()"
          >
            <IconArrow
              class="square-3 text-description motion-safe:transition-transform"
              :class="{'rotate-180': isOpen}"
            />
          </WButtonInputAction>
        </template>

        <template
          v-if="$slots.right"
          #right
        >
          <slot
            name="right"
            :unclickable="toggleScope?.unclickable"
          />
        </template>
      </WInput>
    </template>

    <!-- The dropdown or bottom sheet scrolls the menu on its own — in a sheet with room under it for the keyboard. -->
    <template
      v-if="!static"
      #content
    >
      <div
        v-if="isMobile"
        class="pb-[50vh]"
      >
        <slot
          name="content"
          v-bind="{focused, focus, blur}"
        />
      </div>

      <slot
        v-else
        name="content"
        v-bind="{focused, focus, blur}"
      />
    </template>
  </component>
</template>

<script lang="ts" setup generic="Type extends InputType = 'text', ClearValue extends InputClearValue = ''">
import type {InputClearValue, InputSuggestProps, WrapSelection} from './types'

import {type VNode, computed, ref, shallowRef, useTemplateRef} from 'vue'

import WButtonInputAction from '@/components/Button/WButtonInputAction.vue'
import WDropdownAdaptive from '@/components/DropdownMenu/WDropdownAdaptive.vue'
import WInput from '@/components/Input/WInput.vue'

import IconArrow from '@/assets/icons/IconArrow.svg?component'

import {HorizontalAlign} from '@/utils/HorizontalAlign'
import {useIsMobile} from '@/utils/mobile'
import {getText} from '@/utils/texts'
import {useClearValue} from '@/utils/useClearValue'
import {useComponentStates} from '@/utils/useComponentStates'

import InputSuggestEmbedded from './components/InputSuggestEmbedded.vue'
import InputSuggestStatic from './components/InputSuggestStatic.vue'

type ModelValue = Required<InputSuggestProps<Type>>['modelValue']
type EmitType = NonNullable<ModelValue> | Extract<ClearValue, null>

defineOptions({inheritAttrs: false})

const props = withDefaults(
  defineProps<InputSuggestProps<Type, ClearValue>>(),
  {
    horizontalAlign: HorizontalAlign.FILL,
    readonly: undefined,
    disabled: undefined,
    skeleton: undefined,
  },
)

const getClearValue = useClearValue(props, '')

const emit = defineEmits<{
  /** The typed value. Not emitted while `loading`. */
  (e: 'update:model-value', event: EmitType): void
  /** Enter without modifiers. */
  (e: 'keypress:enter', event: KeyboardEvent): void
  /** Arrow Up without modifiers. */
  (e: 'keypress:up', event: KeyboardEvent): void
  /** Arrow Down without modifiers. */
  (e: 'keypress:down', event: KeyboardEvent): void
  /** Backspace or Delete without modifiers. */
  (e: 'keypress:delete', event: KeyboardEvent): void
  /** The menu opened, on focus. */
  (e: 'open'): void
  /** The menu closed. */
  (e: 'close'): void
  /** The clear button was clicked. */
  (e: 'click:clear'): void
  /** The input got focus. On mobile, not emitted by the field that opens the bottom sheet. */
  (e: 'focus', value: FocusEvent | undefined): void
  /** The input lost focus. On mobile, not emitted by the field that opens the bottom sheet. */
  (e: 'blur', value: FocusEvent): void
}>()

const {isReadonly, isDisabled} = useComponentStates(props)

const isOpen = ref(false)
const focused = ref(false)
const inputRef = useTemplateRef('input')
const inputCopyRef = useTemplateRef('inputCopy')
const parentEl = shallowRef<Element | null>(null)
const {isMobile} = useIsMobile()

const isDisabledComputed = computed(() => isReadonly.value || isDisabled.value)

const isStatic = computed(() => props.static || props.embedded)

// The field typed in — on phones, its copy in the bottom sheet while that is open: the `toggle` slot is repeated there with `unclickable` false.
const getInput = () => inputCopyRef.value ?? inputRef.value

const open = () => {
  if (isDisabledComputed.value || isOpen.value) return

  parentEl.value = inputRef.value?.getFieldEl() ?? null
  isOpen.value = true

  emit('open')
}

const close = () => {
  if (!isOpen.value) return

  isOpen.value = false
  parentEl.value = null

  emit('close')
}

const focus = () => {
  open()

  getInput()?.focus()
}

const blur = () => getInput()?.blur()

// Closed by the overlay — Escape, a swipe, or another dropdown taking its place. On desktop the menu is open while the input has focus, so it lets go of it too.
const dismiss = () => {
  if (!isMobile.value) blur()

  close()
}

const scrollToInput = () => inputRef.value?.scrollToInput()
const wrapSelection = (value: WrapSelection) => getInput()?.wrapSelection(value)
const setCaret = (indexStart: number, indexEnd?: number) => getInput()?.setCaret(indexStart, indexEnd)
const getCaret = () => getInput()?.getCaret()

/** @deprecated The menu follows the field as it changes size on its own. */
const updateDropdown = () => {}

defineExpose({
  focus,
  blur,
  close,
  updateDropdown,
  scrollToInput,
  wrapSelection,
  setCaret,
  getCaret,
})

defineSlots<{
  /** Replaces the `title` text. */
  title?: () => void
  /** Content between the title and the field. */
  subtitle?: () => void
  /** Extra buttons in the textarea toolbar — `wrapSelection` applies a formatting to the selected text. Shows the toolbar on its own. */
  toolbar?: (props: {wrapSelection: (value: WrapSelection) => void}) => void
  /** Content before the text inside the field, such as chips. `unclickable` is `true` for the field that opens the mobile bottom sheet. */
  prefix?: (props: {unclickable?: boolean | null}) => void
  /** Content right before the text, in the same box as the input. */
  before?: (props: {modelValue: ModelValue | undefined, focused: boolean}) => void
  /** Content to the right of the field. `unclickable` is `true` for the field that opens the mobile bottom sheet. */
  right?: (props: {unclickable?: boolean | null}) => void
  /** Content under the field, after a `static` menu. */
  bottom?: () => void
  /** Menu content. `focus` and `blur` move focus to and from the input, which opens and closes the menu. */
  content?: (props: {focused: boolean, blur: () => void, focus: () => void}) => VNode[]
}>()
</script>
