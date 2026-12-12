<template>
  <WInput
    v-model="search"
    placeholder="Search plants"
    :icon="markRaw(IconSearch)"
    allow-clear
    no-margin
    class="max-w-md"
  >
    <template #suffix>
      <span class="flex h-[calc(var(--w-input-height,2.75rem)-2px)] items-center px-1 text-xs text-description tabular-nums">
        {{ current }}/{{ total }}
      </span>

      <WButtonInputAction
        :icon="markRaw(IconArrow)"
        tooltip-text="Previous match"
        class="[&_svg]:rotate-180"
        top
        @click="current = current > 1 ? current - 1 : total"
      />

      <WButtonInputAction
        :icon="markRaw(IconArrow)"
        tooltip-text="Next match"
        top
        @click="current = current < total ? current + 1 : 1"
      />
    </template>
  </WInput>
</template>

<script lang="ts" setup>
import {markRaw, ref} from 'vue'

import WButtonInputAction from 'eco-vue-js/dist/components/Button/WButtonInputAction.vue'
import WInput from 'eco-vue-js/dist/components/Input/WInput.vue'

import IconArrow from 'eco-vue-js/dist/assets/icons/IconArrow'
import IconSearch from 'eco-vue-js/dist/assets/icons/IconSearch'

const search = ref<string | undefined>('fern')
const current = ref(1)
const total = 3
</script>
