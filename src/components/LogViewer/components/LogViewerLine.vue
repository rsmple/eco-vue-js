<template>
  <div
    class="group grid gap-x-3 pr-(--w-log-padding,0.75rem) [contain-intrinsic-block-size:auto_1.25rem] [content-visibility:auto]"
    :class="[
      selected ? SELECTED_BACKGROUND : 'hover:bg-surface-muted',
      timestamp !== undefined ? 'grid-cols-[calc(var(--w-log-gutter)+var(--w-log-padding,0.75rem))_auto_minmax(0,1fr)]' : 'grid-cols-[calc(var(--w-log-gutter)+var(--w-log-padding,0.75rem))_minmax(0,1fr)]',
      levelClass,
    ]"
    v-bind="{'data-line': number}"
  >
    <!-- Stuck to the left with the log's own background, so with wrap off the number stays in view while the line scrolls under it. -->
    <!-- A link to the line: a click picks it, with Shift the lines up to it, and its address can be copied as any link's. -->
    <a
      :href="formatLineHash({start: number, end: number})"
      class="sticky left-0 -mr-3 cursor-pointer pr-3 pl-(--w-log-padding,0.75rem) text-right tabular-nums no-underline outline-hidden select-none hover:underline focus-visible:underline"
      :class="[
        selected ? SELECTED_BACKGROUND : 'bg-surface-subtle group-hover:bg-surface-muted',
        entry.stream === 'stderr' ? 'text-tone tone-info' : 'text-subtle',
      ]"
      :title="numberTitle"
      @click.prevent="$emit('select', $event.shiftKey)"
    >{{ number }}</a>

    <time
      v-if="timestamp !== undefined"
      :datetime="entry.timestamp"
      :title="entry.timestamp"
      class="text-description tabular-nums select-none"
    >{{ timestamp }}</time>

    <span :class="wrap ? 'whitespace-pre-wrap wrap-anywhere' : 'whitespace-pre'"><template
      v-for="(part, index) in parts"
      :key="index"
    ><mark
      v-if="part.match"
      class="rounded-xs tone-warning"
      :class="part.active ? 'bg-tone-fill text-tone-on' : 'bg-tone-fill/35 text-current'"
      v-bind="{'data-active-match': part.active || undefined}"
    ><template v-if="part.pieces"><span
      v-for="(piece, pieceIndex) in part.pieces"
      :key="pieceIndex"
      :class="part.active ? undefined : piece.className"
      :style="markedStyle(piece.style, part.active)"
    >{{ piece.text }}</span></template><template v-else>{{ part.text }}</template></mark><template v-else-if="part.pieces"><span
      v-for="(piece, pieceIndex) in part.pieces"
      :key="pieceIndex"
      :class="piece.className"
      :style="piece.style"
    >{{ piece.text }}</span></template><template v-else>{{ part.text }}</template></template></span>
  </div>
</template>

<script lang="ts" setup>
import type {LogStyleRun, LogTextStyle} from '../models/ansi'
import type {LogEntry} from '../types'

import {computed} from 'vue'

import {applyStyleRuns, formatLineHash, formatLogTime, splitByMatches} from '../models/models'

/** Opaque, as the number's background must be, for it covers the line scrolling under it. */
const SELECTED_BACKGROUND = 'bg-[color-mix(in_oklab,var(--w-info)_16%,var(--w-surface-subtle))]'

const props = defineProps<{
  entry: LogEntry
  /** The message with its escape codes taken out, and the styles they gave it. */
  text: string
  runs: LogStyleRun[]
  number: number
  matches: number[]
  queryLength: number
  activeStart: number | undefined
  levelClass: string | undefined
  showTime: boolean
  wrap: boolean
  selected: boolean
}>()

defineEmits<{
  /** The number was clicked: `extend` picks the lines from the one picked before up to this one. */
  (e: 'select', extend: boolean): void
}>()

const timestamp = computed(() => props.showTime ? formatLogTime(props.entry.timestamp) : undefined)

// With the times hidden, the line's time is still a hover away, on its number.
const numberTitle = computed(() => [props.entry.stream, props.showTime ? undefined : props.entry.timestamp].filter(Boolean).join(' · ') || undefined)

/** In a match the mark's fill shows through; the active one keeps its own text colour too, to read on that fill. */
const markedStyle = (style: LogTextStyle | undefined, active: boolean): LogTextStyle | undefined => {
  if (!style) return undefined

  const result = {...style}

  delete result['background-color']

  if (active) delete result.color

  return result
}

const parts = computed(() => applyStyleRuns(splitByMatches(props.text, props.matches, props.queryLength, props.activeStart), props.runs))
</script>
