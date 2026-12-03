<template>
  <div
    ref="card"
    class="relative grid grid-cols-[auto_1fr] gap-x-4 rounded-xl border border-solid border-line-subtle pl-[calc(1rem+3px)] text-sm text-accent"
    :class="[
      notifyTypeToneMap[item.type],
      history ? 'w-full bg-surface-subtle' : 'my-1.5 w-[min(24rem,calc(100vw-2rem))] surface-dropdown shadow-lg',
    ]"
  >
    <!-- The type's stripe, over the border as the card's left edge. It curves with the corners, and lies over a glass rim so it keeps its color. -->
    <div
      class="pointer-events-none absolute -inset-px z-1 rounded-xl inset-shadow-[4px_0_var(--w-tone-fill)]"
      aria-hidden="true"
    />

    <WCounter
      v-show="item.count > 1"
      class="absolute top-[-0.5em] left-[-0.75em] z-2 text-xs shadow-md"
      :count="item.count"
      :semantic-type="notifyTypeSemanticTypeMap[item.type]"
    />

    <div class="py-2.5">
      <component
        :is="notifyTypeIconMap[item.type]"
        class="square-5 text-tone-fill"
      />
    </div>

    <div class="grid grid-cols-[1fr_auto] gap-4">
      <div class="py-2.5 font-semibold">
        <template v-if="typeof item.title === 'string'">
          {{ item.title }}
        </template>
        <component
          :is="item.title"
          v-else
        />
      </div>

      <button
        v-if="!(history && isNotifyPending(item))"
        class="flex cursor-pointer self-start p-2 text-description w-ripple-hover w-ripple-trigger"
        :aria-label="getText('closeNotification')"
        @click.stop="$emit('click:close', item)"
      >
        <div class="w-ripple relative flex square-6 items-center justify-center rounded-full">
          <IconCancel class="square-3.5" />
        </div>
      </button>
    </div>

    <div class="col-start-2 -mt-1.5 grid grid-cols-1 gap-1 pr-4 pb-2">
      <div
        v-if="typeof item.caption === 'string' || item.userInput"
        class="wrap-break-word [word-break:break-word] whitespace-pre-wrap"
      >{{ item.caption }}<span
        v-if="item.userInput"
        class="break-all"
      >{{ item.caption ? ' ' : '' }}{{ item.userInput }}</span></div>
      <component
        :is="item.caption"
        v-else-if="item.caption"
      />

      <component
        :is="item.component"
        v-if="item.component"
        v-bind="item.componentProps"
        @update="updateNotify(item.id, $event)"
        @remove="discardNotify(item.id)"
      />

      <WButton
        v-if="item.to"
        :to="item.to"
        :semantic-type="SemanticType.SECONDARY"
        class="mt-1 justify-self-start text-xs w-button-h-8"
      >
        {{ linkText }} <IconBack class="rotate-180" />
      </WButton>

      <template v-if="item.items">
        <button
          class="mt-1 cursor-pointer justify-self-start text-xs font-semibold text-tone tone-primary"
          :aria-expanded="isExpanded"
          @click.stop="isExpanded = !isExpanded"
        >
          {{ isExpanded ? getText('hide') : getCountText('showAll', item.items.length) }}
        </button>

        <div
          v-show="isExpanded"
          class="grid max-h-60 overflow-y-auto overscroll-y-contain text-xs"
        >
          <div
            v-for="child in item.items"
            :key="child.id"
            class="grid grid-cols-[auto_1fr_auto] items-center gap-x-2 border-t border-solid border-line-subtle py-1"
          >
            <component
              :is="notifyTypeIconMap[child.type]"
              :class="notifyTypeToneMap[child.type]"
              class="square-4 text-tone"
            />

            <div class="flex min-w-0 items-center gap-2">
              <div class="min-w-0 flex-1 truncate">
                <template v-if="typeof (child.caption || child.title) === 'string'">
                  {{ child.caption || child.title }}
                </template>
                <component
                  :is="child.caption || child.title"
                  v-else
                />
              </div>

              <component
                :is="child.component"
                v-if="child.component"
                v-bind="child.componentProps"
                compact
                @update="updateNotify(child.id, $event)"
                @remove="discardNotify(child.id)"
              />
            </div>

            <button
              v-if="!isNotifyPending(child)"
              class="flex cursor-pointer text-description w-ripple-hover w-ripple-trigger"
              :aria-label="getText('closeNotification')"
              @click.stop="$emit('click:close', child)"
            >
              <div class="w-ripple relative flex square-6 items-center justify-center rounded-full">
                <IconCancel class="square-3" />
              </div>
            </button>

            <div
              v-else
              class="square-6"
            />
          </div>
        </div>
      </template>

      <div
        v-if="history"
        class="text-xs text-description"
      >
        {{ isSameDate(new Date(), item.date) ? timeFormat(item.date) : datetimeFormat(item.date, {year: 'auto', seconds: false}) }}
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import type {NotifyItem} from '../models/types'

import {computed, ref, useTemplateRef} from 'vue'

import WButton from '@/components/Button/WButton.vue'
import WCounter from '@/components/Counter/WCounter.vue'

import IconBack from '@/assets/icons/IconBack.svg?component'
import IconCancel from '@/assets/icons/IconCancel.svg?component'

import {useOptionalRouter} from '@/composables/useOptionalRouter'
import {SemanticType} from '@/utils/SemanticType'
import {datetimeFormat, isSameDate, timeFormat} from '@/utils/dateTime'
import {getCountText, getText} from '@/utils/texts'
import {useLensGlass} from '@/utils/useLensGlass'

import {NotifyType} from '../models/NotifyType'
import {discardNotify, isNotifyPending, notifyTypeIconMap, notifyTypeSemanticTypeMap, updateNotify} from '../models/notifyCenter'

const props = defineProps<{
  item: NotifyItem
  /** Shown in the notify center: full width, with the time, and a pending one can't be closed. */
  history?: boolean
}>()

defineEmits<{
  (e: 'click:close', value: NotifyItem): void
}>()

const notifyTypeToneMap: Record<NotifyType, string> = {
  [NotifyType.PENDING]: 'tone-primary',
  [NotifyType.SUCCESS]: 'tone-positive',
  [NotifyType.WARN]: 'tone-warning',
  [NotifyType.DANGER]: 'tone-negative',
}

const router = useOptionalRouter()

// A toast floats over the page like a dropdown, so it takes the same material. In the notify center it lies in the center's own frame, so it stays plain.
const cardRef = useTemplateRef('card')

useLensGlass(() => props.history ? null : cardRef.value)

const isExpanded = ref(false)

const linkText = computed(() => {
  if (!props.item.to) return undefined

  if (props.item.to instanceof Object && 'meta' in props.item.to && props.item.to.meta instanceof Object && 'title' in props.item.to.meta) {
    return props.item.to.meta.title
  }

  return router.resolve(props.item.to).meta?.title
})
</script>
