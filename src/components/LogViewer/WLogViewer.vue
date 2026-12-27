<template>
  <!-- Contained sideways: with wrap off, long lines scroll inside the log instead of widening the column around it. -->
  <div
    class="relative flex min-h-0 min-w-0 flex-col contain-[inline-size]"
    :class="flush
      ? '-mb-(--w-section-padding,0px) h-[calc(100%+var(--w-section-padding,0px))] gap-3'
      : 'h-full gap-2'"
  >
    <!-- The buttons share a row with the title, so the search below has the whole width for its text, count and arrows. -->
    <!-- When the title would be left a few letters, the buttons go under it, as one group. -->
    <div class="flex flex-wrap items-center gap-2">
      <div class="min-w-0 flex-1 basis-32">
        <slot name="title" />
      </div>

      <div class="ml-auto flex items-center gap-2">
        <!-- Only for logs that say which stream each line came from. Many tools write their progress to stderr, so it is no sign of an error. -->
        <WDropdownAdaptive
          v-if="hasStreams"
          :is-open="streamMenuOpen"
          :horizontal-align="HorizontalAlign.CENTER"
          @close="streamMenuOpen = false"
        >
          <template #toggle>
            <WButtonInput
              :icon="markRaw(IconLayer)"
              :tooltip-text="`${ getText('logStream') }: ${ stream ?? getText('logAllStreams') }`"
              :active="!!stream || streamMenuOpen"
              :aria-expanded="streamMenuOpen"
              tooltip-top
              @click="streamMenuOpen = !streamMenuOpen"
            />
          </template>

          <template #header>
            {{ getText('logStream') }}
          </template>

          <template #content>
            <div class="w-40 py-2">
              <WMenuItem
                v-for="option in STREAMS"
                :key="option ?? 'all'"
                :active="stream === option"
                @click="stream = option; streamMenuOpen = false"
              >
                {{ option ?? getText('logAllStreams') }}
              </WMenuItem>
            </div>
          </template>
        </WDropdownAdaptive>

        <!-- Only for logs whose lines carry a time. Hidden at first: most lines are read for what they say, and the time takes width from it. -->
        <WButtonInput
          v-if="hasTime"
          :icon="markRaw(IconTime)"
          :tooltip-text="getText('logTime')"
          :active="time"
          :aria-pressed="time"
          tooltip-top
          @click="time = !time"
        />

        <WButtonInput
          :icon="markRaw(IconTextWrap)"
          :tooltip-text="getText('logWrap')"
          :active="wrap"
          :aria-pressed="wrap"
          tooltip-top
          @click="wrap = !wrap"
        />

        <WButtonInput
          :icon="iconCopy"
          :tooltip-text="getText('logCopy')"
          :disabled="!rows.length"
          tooltip-top
          @click="doCopy"
        />

        <WButtonInput
          v-if="downloadName"
          :icon="markRaw(IconDownload)"
          :tooltip-text="getText('download')"
          :disabled="!rows.length"
          tooltip-top
          @click="download"
        />

        <slot name="toolbar" />
      </div>
    </div>

    <div class="flex shrink-0 items-center gap-2">
      <WInput
        :model-value="search"
        :placeholder="getText('logSearch')"
        :icon="markRaw(IconSearch)"
        allow-clear
        no-margin
        class="min-w-0 flex-1"
        @update:model-value="search = $event === undefined || $event === null ? '' : String($event)"
        @keypress:enter="$event.shiftKey ? goToMatch(-1) : goToMatch(1)"
      >
        <template
          v-if="query"
          #suffix
        >
          <span
            class="flex h-[calc(var(--w-input-height,2.75rem)-2px)] items-center px-1 text-xs whitespace-nowrap tabular-nums"
            :class="matchList.length ? 'text-description' : 'text-negative'"
            aria-live="polite"
          >
            <template v-if="matchList.length">{{ activeMatch + 1 }}/{{ matchList.length }}</template>
            <template v-else>{{ getText('logNoMatches') }}</template>
          </span>

          <WButtonInputAction
            :tooltip-text="getText('logPreviousMatch')"
            :disabled="!matchList.length"
            tooltip-top
            @click="goToMatch(-1)"
          >
            <IconArrow class="square-[1.125em] rotate-180" />
          </WButtonInputAction>

          <WButtonInputAction
            :icon="markRaw(IconArrow)"
            :tooltip-text="getText('logNextMatch')"
            :disabled="!matchList.length"
            tooltip-top
            @click="goToMatch(1)"
          />

          <WButtonInputAction
            :icon="markRaw(IconFilter)"
            :tooltip-text="getText('logFilter')"
            :pressed="filter"
            :class="{'text-tone tone-primary': filter}"
            tooltip-top
            @click="filter = !filter"
          />
        </template>
      </WInput>

      <!-- The log's errors and warnings, one at a time: a click picks the next, with Shift the one before. -->
      <WButtonInput
        v-for="issue in issueButtons"
        :key="issue.level"
        :icon="issue.icon"
        :counter="issue.lines.length"
        :semantic-type="issue.semanticType"
        :active="issue.position !== undefined"
        :tooltip-text="issue.label"
        tooltip-top
        class="shrink-0"
        @click="goToIssue(issue.level, $event.shiftKey ? -1 : 1)"
      />
    </div>

    <div
      ref="scroller"
      role="log"
      :aria-busy="loading"
      class="min-h-0 flex-1 overflow-auto overscroll-y-contain border-solid border-line-subtle bg-surface-subtle font-mono text-xs leading-5"
      :class="[
        flush
          ? 'w-frame-bleed border-t [--w-log-padding:max(var(--w-frame-padding,0px),0.75rem)]'
          : 'rounded-xl border [--w-log-padding:0.75rem]',
        {'overscroll-x-contain': !wrap},
      ]"
      :style="scrollerStyle"
      @scroll.passive="updateAtBottom"
    >
      <div
        ref="content"
        class="pt-2 pb-(--w-log-padding)"
        :class="{'w-max min-w-full': !wrap}"
      >
        <!-- The lines around the log start where the lines' time does: a time and text in them line up with the lines'. -->
        <div
          v-if="$slots.before"
          class="sticky left-0 w-(--w-log-view,auto) pr-(--w-log-padding) pl-[calc(var(--w-log-gutter)+var(--w-log-padding)+0.75rem)]"
        >
          <slot name="before" />
        </div>

        <!-- Lines to come while the first ones load, so the log does not look empty. Never for a log that is just empty. -->
        <template v-if="showSkeleton">
          <div
            v-for="index in SKELETON_LINES"
            :key="index"
            aria-hidden="true"
            class="grid h-5 grid-cols-[calc(var(--w-log-gutter)+var(--w-log-padding))_minmax(0,1fr)] items-center gap-x-3 pr-(--w-log-padding)"
          >
            <span />
            <WSkeleton class="w-skeleton-h-2" />
          </div>
        </template>

        <LogViewerLine
          v-for="(row, index) in rows"
          :key="row.number"
          :entry="row.entry"
          :text="row.message.text"
          :runs="row.runs"
          :number="row.number"
          :matches="row.matches"
          :query-length="query.length"
          :active-start="matchList[activeMatch]?.row === index ? matchList[activeMatch].start : undefined"
          :level-class="row.levelClass"
          :show-time="showTime"
          :wrap="wrap"
          :selected="!!lines && row.number >= lines.start && row.number <= lines.end"
          @select="selectLine(row.number, $event)"
        />

        <!-- The lines failed to come: said in the log, where they would be, with a way to ask for them again. Lines
        already in stay, as a later fetch failing leaves them true. -->
        <div
          v-if="error"
          role="alert"
          class="sticky left-0 flex w-(--w-log-view,auto) flex-wrap items-center gap-x-3 pr-(--w-log-padding) pl-[calc(var(--w-log-gutter)+var(--w-log-padding)+0.75rem)] text-negative"
        >
          <span>{{ entries.length ? getText('logLoadMoreFailed') : getText('logLoadFailed') }}</span>

          <button
            type="button"
            class="cursor-pointer text-tone outline-hidden tone-primary hover:underline focus-visible:underline disabled:cursor-default disabled:opacity-60 disabled:hover:no-underline"
            :disabled="retrying"
            @click="$emit('retry')"
          >
            {{ getText('retry') }}
          </button>
        </div>

        <div
          v-else-if="!rows.length && !live && !loading"
          class="sticky left-0 w-(--w-log-view,auto) pr-(--w-log-padding) pl-[calc(var(--w-log-gutter)+var(--w-log-padding)+0.75rem)] text-description"
        >
          {{ (query && filter) || (stream && hasStreams && entries.length) ? getText('logNoMatches') : getText('logEmpty') }}
        </div>

        <div
          v-if="$slots.after && !showSkeleton"
          class="sticky left-0 w-(--w-log-view,auto) pr-(--w-log-padding) pl-[calc(var(--w-log-gutter)+var(--w-log-padding)+0.75rem)]"
        >
          <slot name="after" />
        </div>
      </div>
    </div>

    <!-- A notice over the log's end, as of what comes next: it takes the place of the button to the end. -->
    <div
      v-if="$slots.notice"
      class="absolute right-0 bottom-3 max-w-full"
    >
      <slot name="notice" />
    </div>

    <button
      v-else-if="!atBottom"
      type="button"
      class="absolute right-3 bottom-3 flex cursor-pointer items-center gap-1 rounded-full bg-surface-raised py-1 pr-3 pl-2 text-xs shadow-md outline-hidden focus-visible:ring-2 focus-visible:ring-focus"
      @click="scrollToBottom"
    >
      <IconArrow class="square-4" />
      {{ newLines ? getCountText('logNewLines', newLines) : getText('logJumpToEnd') }}
    </button>
  </div>
</template>

<script lang="ts" setup>
import type {LogEntry, LogLevel, LogLevelPattern, LogLineRange, LogStream} from './types'

import {computed, markRaw, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch} from 'vue'

import WButtonInput from '@/components/Button/WButtonInput.vue'
import WButtonInputAction from '@/components/Button/WButtonInputAction.vue'
import WDropdownAdaptive from '@/components/DropdownMenu/WDropdownAdaptive.vue'
import WInput from '@/components/Input/WInput.vue'
import WMenuItem from '@/components/MenuItem/WMenuItem.vue'
import WSkeleton from '@/components/Skeleton/WSkeleton.vue'

import IconArrow from '@/assets/icons/IconArrow.svg?component'
import IconCloseCircle from '@/assets/icons/IconCloseCircle.svg?component'
import IconDanger from '@/assets/icons/IconDanger.svg?component'
import IconDownload from '@/assets/icons/IconDownload.svg?component'
import IconFilter from '@/assets/icons/IconFilter.svg?component'
import IconLayer from '@/assets/icons/IconLayer.svg?component'
import IconSearch from '@/assets/icons/IconSearch.svg?component'
import IconTextWrap from '@/assets/icons/IconTextWrap.svg?component'
import IconTime from '@/assets/icons/IconTime.svg?component'

import {HorizontalAlign} from '@/utils/HorizontalAlign'
import {SemanticType} from '@/utils/SemanticType'
import {getCountText, getPositionText, getText} from '@/utils/texts'
import {useCopy} from '@/utils/useCopy'

import LogViewerLine from './components/LogViewerLine.vue'
import {type LogMessage, type LogStyleRun, parseAnsi} from './models/ansi'
import {DEFAULT_LOG_LEVEL_PATTERNS, DEFAULT_LOG_WORD_PATTERNS, findMatches, findWordRuns, logEntryToText} from './models/models'

const STREAMS: (LogStream | null)[] = [null, 'stdout', 'stderr']

const SKELETON_LINES = 8

/** How close to the end, in pixels, still counts as at the end, so new lines keep the view there. */
const AT_BOTTOM_THRESHOLD = 40

type LogRow = {
  entry: LogEntry
  message: LogMessage
  /** The tool's colours, or else the words coloured by `wordPatterns`. */
  runs: LogStyleRun[]
  number: number
  matches: number[]
  levelClass: string | undefined
  level: LogLevel | undefined
}

const props = withDefaults(defineProps<{
  /** The log's lines, in order: `useTextLogEntries` and `useLogEntries` make them from a text or from entries that come a few at a time. */
  entries: LogEntry[]
  /** The first lines are on their way. */
  loading?: boolean
  /** More lines may come: no lines yet is not an empty log. */
  live?: boolean
  /** The lines failed to load: says so, with a button to try again, which emits `retry`. */
  error?: boolean
  /** The lines are being asked for again after failing: the retry button waits. */
  retrying?: boolean
  /** Shows a download button, which saves the lines to a file of this name. */
  downloadName?: string
  /**
   * In a section, the lines take its whole width and reach down to its bottom edge, under a line, rather than sitting
   * in a box of their own inside it.
   */
  flush?: boolean
  /** Colour a whole line with no colour of its own, and count it among the errors or warnings: the first that matches wins. */
  levelPatterns?: LogLevelPattern[]
  /** Colour words, rather than the whole line, in lines with no colour of their own. */
  wordPatterns?: LogLevelPattern[]
}>(), {
  downloadName: undefined,
  levelPatterns: () => DEFAULT_LOG_LEVEL_PATTERNS,
  wordPatterns: () => DEFAULT_LOG_WORD_PATTERNS,
})

defineSlots<{
  /** The start of the toolbar row, such as the log's name. */
  title?: () => void
  /** Buttons after the log's own, at the end of the toolbar row. */
  toolbar?: () => void
  /** Above the first line, lined up with the lines' text. */
  before?: () => void
  /** Under the last line, lined up with the lines' text, such as a sign that more lines are coming. */
  after?: () => void
  /** Over the log's end, in place of the button to the end, such as a note on what comes next. */
  notice?: () => void
}>()

defineEmits<{
  /** Asks for the lines again, after they failed to load. */
  (e: 'retry'): void
}>()

/** The search, which highlights matches in the lines. */
const search = defineModel<string>('search', {default: ''})
/** Shows only the lines that match the search. */
const filter = defineModel<boolean>('filter', {default: false})
/** Wraps long lines; off, they scroll sideways. */
const wrap = defineModel<boolean>('wrap', {default: true})
/** Shows each line's time, for a log whose lines carry one. */
const time = defineModel<boolean>('time', {default: false})
/** Shows only the lines of this stream; `null` shows them all. */
const stream = defineModel<LogStream | null>('stream', {default: null})
/** The picked lines, by number. Set from outside, as from a link, the log shows them once they are in. */
const lines = defineModel<LogLineRange | null>('lines', {default: null})
const streamMenuOpen = ref(false)

const scroller = useTemplateRef('scroller')
const content = useTemplateRef('content')

const NO_MATCHES: number[] = []

const query = computed(() => search.value.toLowerCase())

const hasTime = computed(() => props.entries.some(entry => entry.timestamp))
const showTime = computed(() => time.value && hasTime.value)

const showSkeleton = computed(() => props.loading && !props.error && !props.entries.length)

const hasStreams = computed(() => props.entries.some(entry => entry.stream))

// Per entry, for the current search: a line that did not change keeps its props, so it does not render again when
// lines are added after it.
let matchCache = new WeakMap<LogEntry, number[]>()
const messageCache = new WeakMap<LogEntry, LogMessage>()
let levelCache = new WeakMap<LogEntry, LogLevelPattern | null>()
let wordCache = new WeakMap<LogEntry, LogStyleRun[]>()

watch(query, () => matchCache = new WeakMap())
watch(() => props.levelPatterns, () => {
  levelCache = new WeakMap()
  wordCache = new WeakMap()
})
watch(() => props.wordPatterns, () => wordCache = new WeakMap())

/** The message without its escape codes, which search, level colours and the line itself go by. */
const getMessage = (entry: LogEntry): LogMessage => {
  let message = messageCache.get(entry)

  if (!message) {
    message = parseAnsi(entry.message)
    messageCache.set(entry, message)
  }

  return message
}

const getMatches = (entry: LogEntry): number[] => {
  if (!query.value) return NO_MATCHES

  let matches = matchCache.get(entry)

  if (!matches) {
    matches = findMatches(getMessage(entry).text, query.value)
    matchCache.set(entry, matches.length ? matches : NO_MATCHES)
  }

  return matches.length ? matches : NO_MATCHES
}

const getLevelPattern = (entry: LogEntry): LogLevelPattern | null => {
  let value = levelCache.get(entry)

  if (value === undefined) {
    const text = getMessage(entry).text

    value = props.levelPatterns.find(([pattern]) => pattern.test(text)) ?? null
    levelCache.set(entry, value)
  }

  return value
}

/** A line the tool coloured itself keeps its own colours: a level colour over the whole line would hide them. */
const getLevelClass = (entry: LogEntry): string | undefined => getMessage(entry).runs.length ? undefined : getLevelPattern(entry)?.[1] || undefined

/** One source of colour per line: the tool's own, else a level colour over the whole line, else coloured words. */
const getRuns = (entry: LogEntry, message: LogMessage, levelClass: string | undefined): LogStyleRun[] => {
  if (message.runs.length || levelClass) return message.runs

  let runs = wordCache.get(entry)

  if (!runs) {
    runs = findWordRuns(message.text, props.wordPatterns)
    wordCache.set(entry, runs)
  }

  return runs
}

const rows = computed<LogRow[]>(() => {
  const list = props.entries.map((entry, index): LogRow => {
    const message = getMessage(entry)
    const levelClass = getLevelClass(entry)

    return {
      entry,
      message,
      runs: getRuns(entry, message, levelClass),
      number: index + 1,
      matches: getMatches(entry),
      levelClass,
      level: getLevelPattern(entry)?.[2],
    }
  })

  // A stream picked on a log with no streams would hide every line, with no picker to undo it.
  const inStream = stream.value && hasStreams.value ? list.filter(row => row.entry.stream === stream.value) : list

  return filter.value && query.value ? inStream.filter(row => row.matches.length) : inStream
})

const matchList = computed(() => rows.value.flatMap((row, index) => row.matches.map(start => ({row: index, start}))))

const activeMatch = ref(0)

/**
 * Brings the active match to the middle of the log, sideways only when it is out of view. The log scrolls by itself:
 * `scrollIntoView` would scroll every scrolling box around it too, the page included.
 */
const centerActiveMatch = (): void => {
  const element = scroller.value
  const mark = element?.querySelector<HTMLElement>('[data-active-match]')

  if (!element || !mark) return

  const box = element.getBoundingClientRect()
  const rect = mark.getBoundingClientRect()
  const top = element.scrollTop + rect.top - box.top - (element.clientHeight - rect.height) / 2
  const inViewSideways = rect.left >= box.left && rect.right <= box.left + element.clientWidth
  const left = inViewSideways ? element.scrollLeft : element.scrollLeft + rect.left - box.left - (element.clientWidth - rect.width) / 2

  element.scrollTo({top, left})
}

const scrollToActiveMatch = async () => {
  await nextTick()
  centerActiveMatch()
  // Lines off screen are only estimated until they are drawn: once the ones around the match are, it may have moved.
  requestAnimationFrame(centerActiveMatch)
}

const goToMatch = (step: 1 | -1) => {
  const total = matchList.value.length

  if (!total) return

  activeMatch.value = (activeMatch.value + step + total) % total
  scrollToActiveMatch()
}

/** Brings line `number` to the middle of the log, when it is shown. */
const scrollToLine = async (number: number): Promise<boolean> => {
  if (!rows.value.some(row => row.number === number)) return false

  atBottom.value = false

  const center = () => {
    const element = scroller.value
    const line = element?.querySelector<HTMLElement>(`[data-line="${ number }"]`)

    if (!element || !line) return

    const top = element.scrollTop + line.getBoundingClientRect().top - element.getBoundingClientRect().top - (element.clientHeight - line.offsetHeight) / 2

    element.scrollTo({top})
  }

  await nextTick()
  center()
  // Lines off screen are only estimated until they are drawn: once the ones around the line are, it may have moved.
  requestAnimationFrame(center)

  return true
}

/** The lines last picked here or already shown: lines set from outside are shown once, when they come in. */
const shownLines = ref<string | null>(null)

const linesKey = (range: LogLineRange | null) => range ? `${ range.start }-${ range.end }` : null

/** Where a range picked with Shift starts: the line picked before, whichever way the range goes. */
let anchorLine: number | null = null

const selectLine = (number: number, extend: boolean) => {
  let value: LogLineRange | null

  if (extend && lines.value) {
    const anchor = anchorLine ?? lines.value.start

    value = {start: Math.min(anchor, number), end: Math.max(anchor, number)}
  } else {
    // A second click on the one line picked lets it go.
    value = lines.value?.start === number && lines.value.end === number ? null : {start: number, end: number}
    anchorLine = value ? number : null
  }

  shownLines.value = linesKey(value)
  lines.value = value
}

/** Lines set from outside that are not in yet: until they are, the log does not follow its end. */
const linesPending = computed(() => !!lines.value && linesKey(lines.value) !== shownLines.value)

watch([() => linesKey(lines.value), () => rows.value.length], ([key]) => {
  if (!key || !linesPending.value || !lines.value) return

  const start = lines.value.start

  if (!rows.value.some(row => row.number === start)) return

  anchorLine = start
  shownLines.value = key
  scrollToLine(start)
}, {flush: 'post'})

const issueLines = computed(() => {
  const result: Record<LogLevel, number[]> = {error: [], warning: []}

  for (const row of rows.value) if (row.level) result[row.level].push(row.number)

  return result
})

const goToIssue = (level: LogLevel, step: 1 | -1) => {
  const list = issueLines.value[level]

  if (!list.length) return

  const current = lines.value?.start
  let number: number | undefined

  if (current === undefined) number = step === 1 ? list[0] : list[list.length - 1]
  else if (step === 1) number = list.find(item => item > current) ?? list[0]
  else number = list.findLast(item => item < current) ?? list[list.length - 1]

  anchorLine = number
  shownLines.value = linesKey({start: number, end: number})
  lines.value = {start: number, end: number}
  scrollToLine(number)
}

const ISSUES: {level: LogLevel, icon: typeof IconDanger, semanticType: SemanticType}[] = [
  {level: 'error', icon: markRaw(IconCloseCircle), semanticType: SemanticType.NEGATIVE},
  {level: 'warning', icon: markRaw(IconDanger), semanticType: SemanticType.WARNING},
]

/** How many there are, or which of them is picked: the button's badge holds only the count. */
const getIssueText = (level: LogLevel, count: number, position: number | undefined): string => {
  if (level === 'error') return position === undefined ? getCountText('logErrors', count) : getPositionText('logErrorPosition', position, count)

  return position === undefined ? getCountText('logWarnings', count) : getPositionText('logWarningPosition', position, count)
}

const issueButtons = computed(() => ISSUES.flatMap(issue => {
  const list = issueLines.value[issue.level]

  if (!list.length) return []

  // Which of them is picked, when the one picked line is one of them.
  const index = lines.value && lines.value.start === lines.value.end ? list.indexOf(lines.value.start) : -1

  return [{
    ...issue,
    lines: list,
    position: index === -1 ? undefined : index + 1,
    label: `${ getIssueText(issue.level, list.length, index === -1 ? undefined : index + 1) } · ${ getText('logNextIssue') }`,
  }]
}))

// A new search shows its first match, and stops following the end, so new lines do not scroll it away. This watcher
// runs before the one on the rows, which would otherwise take the view to the end when filtering shrinks the rows.
watch(query, () => {
  activeMatch.value = 0

  if (!matchList.value.length) return

  atBottom.value = false
  scrollToActiveMatch()
})

// New lines keep the matches before them in place; when lines go away, the active match falls back into range.
watch(() => matchList.value.length, length => {
  if (activeMatch.value >= length) activeMatch.value = Math.max(length - 1, 0)
})

const atBottom = ref(true)
const newLines = ref(0)

let lastScrollTop = 0

/**
 * Follows the end once it is reached, and stops only when the view goes back up. Lines grow when they are drawn, past
 * the height they were estimated at, which leaves the end below the view without anyone scrolling: that alone must not
 * stop following, or the log stops short of its end.
 */
const updateAtBottom = () => {
  const element = scroller.value

  if (!element) return

  if (linesPending.value) atBottom.value = false
  else if (element.scrollHeight - element.scrollTop - element.clientHeight < AT_BOTTOM_THRESHOLD) atBottom.value = true
  else if (element.scrollTop < lastScrollTop) atBottom.value = false

  lastScrollTop = element.scrollTop

  if (atBottom.value) newLines.value = 0
}

const scrollToBottom = () => {
  const element = scroller.value

  if (!element) return

  element.scrollTop = element.scrollHeight
  // Lines off screen are only estimated until they are drawn: once the last ones are, the end may have moved.
  requestAnimationFrame(() => {
    element.scrollTop = element.scrollHeight
    updateAtBottom()
  })
}

watch(() => props.entries.length, (length, previous) => {
  // The first lines are the log itself, not new ones, also when a link holds the view away from its end.
  if (!atBottom.value && previous && length > previous) newLines.value += length - previous
})

// Lines added or shown while the view is at the end keep it there; otherwise it stays where it was read.
watch(() => rows.value.length, async () => {
  const follow = atBottom.value

  await nextTick()

  if (follow) scrollToBottom()
  else updateAtBottom()
})

// The scroller's visible width: the lines around the log (before, after, empty) take it, so with wrap off they stay in view and wrap as usual instead of stretching to the longest line.
const viewWidth = ref(0)

/** The numbers' width, from the longest, and the visible width the lines around the log take. */
const scrollerStyle = computed(() => ({
  '--w-log-gutter': `${ String(props.entries.length).length }ch`,
  '--w-log-view': viewWidth.value ? `${ viewWidth.value }px` : undefined,
}))

let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  // Every log opens at its end, where a running process writes and a finished one says how it ended, unless a link
  // picked lines in it: those are shown once they come in.
  if (lines.value) atBottom.value = false
  else scrollToBottom()

  resizeObserver = new ResizeObserver(() => {
    viewWidth.value = scroller.value?.clientWidth ?? 0

    if (atBottom.value) scrollToBottom()
    else updateAtBottom()
  })

  if (scroller.value) resizeObserver.observe(scroller.value)
  if (content.value) resizeObserver.observe(content.value)
})

onBeforeUnmount(() => resizeObserver?.disconnect())

defineExpose({
  /** The view is at the end of the log and keeps to it as lines come. */
  following: computed(() => atBottom.value),
})

const toText = (withTime: boolean): string => rows.value.map(row => logEntryToText(row.entry, withTime)).join('\n')

// A copy is of the lines as they show; a download keeps the times, as a log file does.
const {iconCopy, doCopy} = useCopy(() => toText(showTime.value))

const download = () => {
  const url = URL.createObjectURL(new Blob([toText(true)], {type: 'text/plain;charset=utf-8'}))
  const link = document.createElement('a')

  link.href = url
  link.download = props.downloadName ?? 'logs.log'
  link.click()
  URL.revokeObjectURL(url)
}
</script>
