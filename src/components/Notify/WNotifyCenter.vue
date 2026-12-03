<template>
  <div
    :class="{
      'max-h-[min(40rem,calc(100vh-2rem))] w-[min(28rem,calc(100vw-var(--inner-margin,1fr)*2))] grid-rows-[auto_1fr_auto] overflow-hidden rounded-2xl border border-solid border-line-subtle bg-surface': frame === null,
      'flex-1': frame === 'dropdown',
      'pb-[50vh]': frame === 'sheet',
    }"
    role="region"
    class="grid"
    :aria-label="title ?? getText('notifications')"
  >
    <OverlayRegionPart region="header">
      <div
        class="flex items-center justify-between gap-4"
        :class="{'border-b border-solid border-line-subtle px-4 py-3': frame === null}"
      >
        <div class="flex h-8 items-center font-semibold text-accent">
          {{ title ?? getText('notifications') }}
        </div>
      </div>
    </OverlayRegionPart>

    <div
      v-if="!notifyCenterItems.length"
      class="self-center py-2 text-center text-description"
    >
      {{ emptyText ?? getText('noNotifications') }}
    </div>

    <div
      v-else
      class="grid content-start"
      :class="frame === null ? 'overflow-y-auto overscroll-contain px-4 py-3' : 'pt-1'"
    >
      <div
        v-if="notifyCenterActionItems.length"
        class="flex min-h-9 items-center justify-between gap-4 py-1"
      >
        <div class="text-xs font-semibold text-tone uppercase tone-negative">
          {{ actionText ?? getText('actionRequired') }}
        </div>

        <WButton
          v-if="onDismissActions && notifyCenterActionRemovableItems.length"
          :semantic-type="SemanticType.SECONDARY"
          :loading="dismissingActions"
          class="text-xs w-button-h-7"
          @click.stop="dismissActions"
        >
          {{ dismissActionsText ?? getText('dismissAll') }}
        </WButton>
      </div>

      <TransitionGroup
        enter-from-class="opacity-0 grid-rows-[0fr]"
        enter-to-class="opacity-1 grid-rows-[1fr]"
        leave-from-class="opacity-1 grid-rows-[1fr]"
        leave-to-class="opacity-0 grid-rows-[0fr]"
      >
        <div
          v-for="item in notifyCenterActionEntries"
          :key="getNotifyItemKey(item)"
          class="grid motion-safe:transition-[transform,grid-template-rows] motion-safe:duration-300"
        >
          <div class="min-h-0">
            <NotifyCard
              :item="item"
              history
              class="my-1"
              @click:close="removeNotifyEntry"
            />
          </div>
        </div>
      </TransitionGroup>

      <div
        v-if="notifyCenterActionHiddenCount"
        class="py-1 text-center text-xs text-description"
      >
        {{ getCountText('moreCount', notifyCenterActionHiddenCount) }}
      </div>

      <div
        v-if="notifyCenterActivityItems.length"
        class="flex min-h-9 items-center justify-between gap-4 py-1"
        :class="{'mt-1': notifyCenterActionItems.length}"
      >
        <div class="text-xs font-semibold text-description uppercase">
          {{ activityText ?? getText('activity') }}
        </div>

        <WButton
          :semantic-type="SemanticType.SECONDARY"
          class="text-xs w-button-h-7"
          @click.stop="clearNotifyHistory"
        >
          {{ clearText ?? getText('clear') }}
        </WButton>
      </div>

      <TransitionGroup
        enter-from-class="opacity-0 grid-rows-[0fr]"
        enter-to-class="opacity-1 grid-rows-[1fr]"
        leave-from-class="opacity-1 grid-rows-[1fr]"
        leave-to-class="opacity-0 grid-rows-[0fr]"
      >
        <div
          v-for="item in notifyCenterActivityEntries"
          :key="getNotifyItemKey(item)"
          class="grid motion-safe:transition-[transform,grid-template-rows] motion-safe:duration-300"
        >
          <div class="min-h-0">
            <NotifyCard
              :item="item"
              history
              class="my-1"
              @click:close="removeNotifyEntry"
            />
          </div>
        </div>
      </TransitionGroup>

      <div
        v-if="notifyCenterActivityHiddenCount"
        class="py-1 text-center text-xs text-description"
      >
        {{ getCountText('moreCount', notifyCenterActivityHiddenCount) }}
      </div>
    </div>

    <!-- In an overlay, the frame pins it under the list with its buttons. -->
    <OverlayRegionPart
      v-if="$slots.footer"
      region="actions"
    >
      <div
        class="min-w-0 flex-1"
        :class="{'border-t border-solid border-line-subtle px-4 py-3': frame === null}"
      >
        <slot name="footer" />
      </div>
    </OverlayRegionPart>
  </div>
</template>

<script lang="ts" setup>
import type {NotifyCenterProps} from './types'

import {ref} from 'vue'

import WButton from '@/components/Button/WButton.vue'

import OverlayRegionPart from '@/components/Modal/components/OverlayRegionPart.vue'
import {useOverlayFrame, useOverlayFrameOptions} from '@/utils/Overlay'
import {SemanticType} from '@/utils/SemanticType'
import {getCountText, getText} from '@/utils/texts'

import NotifyCard from './components/NotifyCard.vue'
import {
  clearNotifyHistory,
  dismissNotifyActions,
  getNotifyItemKey,
  notifyCenterActionEntries,
  notifyCenterActionHiddenCount,
  notifyCenterActionItems,
  notifyCenterActionRemovableItems,
  notifyCenterActivityEntries,
  notifyCenterActivityHiddenCount,
  notifyCenterActivityItems,
  notifyCenterItems,
  removeNotifyEntry,
} from './models/notifyCenter'

const props = defineProps<NotifyCenterProps>()

defineSlots<{
  /** Under the list, such as a link to a page with every operation. Close the center from it with `closeNotifyCenter`. */
  footer?: () => void
}>()

const frame = useOverlayFrame()

// In an overlay, the frame pads the header, the list and the footer; on its own, it is the frame.
useOverlayFrameOptions(() => ({padded: true}))

const dismissingActions = ref(false)

const dismissActions = (): void => {
  if (!props.onDismissActions || dismissingActions.value) return

  dismissingActions.value = true

  dismissNotifyActions(props.onDismissActions)
    .catch(() => undefined)
    .finally(() => {
      dismissingActions.value = false
    })
}
</script>
