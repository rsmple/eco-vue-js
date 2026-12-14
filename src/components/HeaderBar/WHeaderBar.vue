<template>
  <div
    ref="element"
    class="w-header-bar fixed inset-x-0 top-0 grid h---header-height grid-cols-1 print:hidden"
    :style="{zIndex: BASE_ZINDEX_HEADER_BAR}"
  >
    <div
      ref="background"
      :key="headerPadding"
      class="w-header-bar-bg fixed inset-x-0 top-0 h-[calc(var(--header-height)+var(--header-height-padding))] bg-chrome print:hidden"
      :class="{
        'supports-backdrop:bg-(--w-header-overlay)': isTransparent,
      }"
      :style="{'--header-height-padding': headerPadding + 'px'}"
    />

    <div
      v-show="!visible"
      class="relative flex items-center pl---inner-margin xl-not:pl---header-height"
      :class="{
        'pr---inner-margin': !search
      }"
    >
      <h1
        v-if="title !== undefined || $slots.title"
        class="flex-1 truncate text-xl font-semibold text-accent sm:text-2.5xl"
      >
        <slot name="title">
          {{ title }}
        </slot>
      </h1>

      <div
        v-else
        class="flex min-w-0 flex-1 items-baseline gap-2 text-lg leading-tight sm:text-xl"
      >
        <nav
          v-if="parentTitles.length"
          :aria-label="getText('breadcrumb')"
          class="flex shrink-0 items-baseline gap-2 text-description sm-not:hidden"
        >
          <template
            v-for="(item, index) in parentTitles"
            :key="index"
          >
            <WRouterLink
              v-if="item.to"
              :to="item.to"
              class="max-w-64 truncate no-underline hover:text-accent"
              v-on="item.onClick ? {click: item.onClick} : {}"
            >
              <template v-if="getRouteTitleShort(item) !== undefined">
                {{ getRouteTitleShort(item) }}
              </template>

              <WSkeleton
                v-else
                class="inline-flex w-24"
              />
            </WRouterLink>

            <span
              v-else
              class="max-w-64 truncate"
            >
              {{ getRouteTitleShort(item) }}
            </span>

            <span
              aria-hidden="true"
              class="opacity-50"
            >/</span>
          </template>
        </nav>

        <h1
          v-if="currentTitle"
          class="min-w-0 truncate font-semibold text-accent"
        >
          <template v-if="currentTitle.title !== undefined">
            {{ currentTitle.title }}

            <WTooltip
              :text="currentTitle.title"
              overflow-only
            />
          </template>

          <WSkeleton
            v-else
            class="inline-flex w-40"
          />
        </h1>

        <div
          v-if="currentTitle?.suffix"
          class="flex min-w-max flex-1 items-center self-center"
        >
          <component :is="currentTitle.suffix" />
        </div>
      </div>

      <slot name="right" />

      <button
        v-if="search"
        class="h-full w-ripple-trigger select-none sm:pr---inner-margin"
        :aria-label="getText('openSearch')"
        @click="updateVisible(true)"
      >
        <div class="w-ripple relative flex h-full items-center px-(--w-list-padding,1rem) w-ripple-hover sm-not:px---inner-margin">
          <IconSearch class="square-[1.25em] text-accent" />
        </div>
      </button>
    </div>

    <div
      v-if="search"
      v-show="visible"
      class="grid items-center px---inner-margin xl-not:pl---header-height"
    >
      <component
        :is="slot"
        v-for="(slot, index) in search"
        :key="index"
      />
    </div>
  </div>
</template>

<script lang="ts" setup>
import {computed, onBeforeUnmount, onMounted, provide, ref, useTemplateRef} from 'vue'

import WRouterLink from '@/components/RouterLink/WRouterLink.vue'
import WSkeleton from '@/components/Skeleton/WSkeleton.vue'
import WTooltip from '@/components/Tooltip/WTooltip.vue'

import IconSearch from '@/assets/icons/IconSearch.svg?component'

import {getText} from '@/utils/texts'
import {useLensGlass} from '@/utils/useLensGlass'
import {getRouteTitleShort, useRouteTitles} from '@/utils/useRouteTitle'
import {BASE_ZINDEX_HEADER_BAR, wBaseZIndex} from '@/utils/utils'

import {useHeader} from './use/useHeader'
import {useHeaderSearch} from './use/useHeaderSearch'
import {useHeaderSearchVisible} from './use/useHeaderSearchVisible'

defineProps<{
  /** Title of the page. The `title` slot replaces it. Without both, the header shows the titles of the current route: a breadcrumb of its parents and the page title, see `useRouteTitle`. */
  title?: string
}>()

defineSlots<{
  /** Replaces the `title` text. */
  title?: () => void
  /** Content after the title, before the search button. */
  right?: () => void
}>()

provide(wBaseZIndex, BASE_ZINDEX_HEADER_BAR)

const {headerPadding, updateHeaderHeight} = useHeader()
const {search} = useHeaderSearch()
const {visible, updateVisible} = useHeaderSearchVisible()
const {titles} = useRouteTitles()

const parentTitles = computed(() => titles.value.slice(0, -1))
const currentTitle = computed(() => titles.value.at(-1))
const elementRef = useTemplateRef('element')

useLensGlass(useTemplateRef('background'))

const isTransparent = ref(false)

let timeout: ReturnType<typeof setTimeout> | undefined
let observer: ResizeObserver | null = null

onMounted(() => {
  timeout = setTimeout(() => {
    isTransparent.value = true
    timeout = undefined
  }, 1500)

  if (!elementRef.value) return

  observer = new ResizeObserver(entries => {
    const entry = entries[0]
    if (!entry) return

    const height = entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height
    updateHeaderHeight(height)
  })

  observer.observe(elementRef.value)
})

onBeforeUnmount(() => {
  if (timeout) {
    clearTimeout(timeout)
    timeout = undefined
  }

  observer?.disconnect()
  observer = null
})
</script>
