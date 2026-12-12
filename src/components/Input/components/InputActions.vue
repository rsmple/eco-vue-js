<template>
  <div
    v-if="loading || $slots.default || textSecure || allowCopy || ((allowPaste || allowClear || allowDropFile) && !disabled && !readonly)"
    class="flex"
    :class="{
      'flex-col': textarea,
    }"
    @mousedown.prevent.stop
  >
    <WButtonInputAction
      v-if="allowClear && !readonly"
      :icon="markRaw(IconClose)"
      :disabled="disabled"
      :tooltip-right="textarea"
      :tooltip-text="getText('clear')"
      top
      @click="$emit('click:clear')"
    />

    <WButtonInputAction
      v-if="allowCopy && !textSecure"
      :icon="markRaw(iconCopy)"
      :tooltip-right="textarea"
      :tooltip-text="getText('copy')"
      top
      @click="doCopy"
    />

    <WButtonInputAction
      v-if="allowPaste && !readonly"
      :icon="markRaw(IconPaste)"
      :disabled="disabled"
      :tooltip-right="textarea"
      :tooltip-text="getText('paste')"
      top
      @click="$emit('click:paste')"
    />

    <WButtonInputAction
      v-if="allowDropFile && !readonly"
      :icon="markRaw(IconUpload)"
      :disabled="disabled"
      :tooltip-right="textarea"
      :tooltip-text="getText('readFromFile')"
      top
      @click="$emit('click:drop-file')"
    />

    <WButtonInputAction
      v-if="textSecure"
      :icon="isSecureVisible ? markRaw(IconEye) : markRaw(IconEyeSlash)"
      :tooltip-text="isSecureVisible ? getText('hide') : getText('show')"
      :disabled="disabled || readonly"
      :tooltip-right="textarea"
      top
      @click="isSecureVisible ? $emit('hide:secure', $event) : $emit('show:secure', $event)"
    />

    <div
      v-if="loading"
      class="flex h-full w-11 cursor-progress items-center justify-center text-description"
    >
      <WSpinner class="square-[1.125em]" />
    </div>

    <slot
      name="default"
      :loading="loading"
      :disabled="disabled"
    />
  </div>
</template>

<script lang="ts" setup>
import {markRaw, toRef} from 'vue'

import WButtonInputAction from '@/components/Button/WButtonInputAction.vue'
import WSpinner from '@/components/Spinner/WSpinner.vue'

import IconClose from '@/assets/icons/IconClose.svg?component'
import IconEye from '@/assets/icons/IconEye.svg?component'
import IconEyeSlash from '@/assets/icons/IconEyeSlash.svg?component'
import IconPaste from '@/assets/icons/IconPaste.svg?component'
import IconUpload from '@/assets/icons/IconUpload.svg?component'

import {getText} from '@/utils/texts'
import {useCopy} from '@/utils/useCopy'

const props = defineProps<{
  modelValue?: number | string | null
  loading?: boolean
  allowClear?: boolean
  allowPaste?: boolean
  allowCopy?: boolean
  allowDropFile?: boolean
  disabled?: boolean
  readonly?: boolean
  textSecure?: boolean
  isSecureVisible?: boolean
  focused?: boolean
  textarea?: boolean
}>()

defineEmits<{
  (e: 'click:paste'): void
  (e: 'click:drop-file'): void
  (e: 'show:secure', value: MouseEvent): void
  (e: 'hide:secure', value: MouseEvent): void
  (e: 'click:clear'): void
}>()

const {doCopy, iconCopy} = useCopy(toRef(props, 'modelValue'))
</script>