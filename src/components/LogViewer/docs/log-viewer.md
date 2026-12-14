---
group: Display
description: WLogViewer — a log's lines with numbers, colours, search, errors and warnings to step through, and lines to link to, following its end as lines come.
---

# Log viewer

`WLogViewer` shows a log as numbered lines and keeps to its end as lines come, until the view is scrolled up; a button then goes back to the end and counts the lines that came meanwhile. It fills its parent's height.

Each entry is a `LogEntry`: a `message`, and optionally a `timestamp` (an ISO date) and a `stream` (`stdout` or `stderr`). A log that comes as one text becomes entries with `useTextLogEntries`, and one that comes as entries a few at a time with `useLogEntries` — both from `eco-vue-js/dist/utils/logEntries`, and both keep the lines already shown, so they don't render again as the log grows. A carriage return starts its line over, as in a terminal, so a progress bar reads as its last state.

- **Colours**: escape codes a tool writes are shown as colours and left out of search and copy. A line with no colours of its own takes a colour from `levelPatterns` — errors red, warnings yellow — or else has its level words coloured by `wordPatterns`.
- **Errors and warnings**: lines that `levelPatterns` count as one get a button beside the search, with their count. A click picks the next, Shift+click the one before.
- **Search**: highlights matches, steps through them with Enter and Shift+Enter, and its filter button shows only the matching lines.
- **Lines**: a click on a number picks the line, Shift+click a range, bound with `v-model:lines`. Each number is a link to `#L12`; `parseLineHash` and `formatLineHash` turn such a hash into a range and back, to keep the picked lines in the page's URL.
- **Toolbar**: wrap, copy, and with `downloadName` a download. A stream picker shows only when the entries have streams, and a time button only when they have times (`v-model:time`, off at first). The `toolbar` slot adds buttons, and `title` fills the row's start.

<!-- @example LogViewer/Basic -->

<DocsDemo name="LogViewer/Basic" />

```vue
<template>
  <div class="h-96">
    <WLogViewer
      v-model:lines="lines"
      :entries="entries"
      download-name="greenhouse-watering.log"
    >
      <template #title>
        <span class="font-semibold">Morning watering</span>
      </template>
    </WLogViewer>
  </div>
</template>

<script lang="ts" setup>
import {ref} from 'vue'

import type {LogLineRange} from 'eco-vue-js/dist/components/LogViewer/types'
import {useTextLogEntries} from 'eco-vue-js/dist/utils/logEntries'

import WLogViewer from 'eco-vue-js/dist/components/LogViewer/WLogViewer.vue'

const ESC = '\x1b'

const text = [
  'Greenhouse controller 2.4.1',
  'ZONE: east beds',
  '06:00:01 INFO reading soil sensors',
  `06:00:02 ${ ESC }[32mOK${ ESC }[0m bed 1, tomatoes: moisture 41%`,
  `06:00:02 ${ ESC }[32mOK${ ESC }[0m bed 2, basil: moisture 38%`,
  '06:00:03 WARN bed 3, lettuce: moisture 12%, below the 20% threshold',
  '06:00:04 INFO opening valve 3 for 90 s',
  '06:01:34 INFO valve 3 closed, bed 3 now at 27%',
  '06:01:35 ERROR pump 2 failed to start: no pressure on the line',
  '06:01:36 WARN skipping beds 4 to 6, fed by pump 2',
  '06:01:37 DEBUG next reading in 15 min',
  '06:01:38 watering finished successfully for beds 1 to 3',
].join('\n')

const entries = useTextLogEntries(text)

const lines = ref<LogLineRange | null>(null)
</script>
```

<!-- @example-end -->

## Live

With `live`, no lines yet is a log still to come, not an empty one; `loading` shows placeholder lines until the first come. When fetching them fails, `error` says so in the log, where the lines would be, with a button that emits `retry` — `retrying` makes it wait. The `after` slot sits under the last line, such as for a sign that more are coming, and `notice` over the log's end, in place of the button to it. `flush` makes the log take a section's whole width down to its bottom edge, and the exposed `following` says whether the view keeps to the end.

<!-- @example LogViewer/Live -->

<DocsDemo name="LogViewer/Live" />

```vue
<template>
  <div class="grid gap-3">
    <div class="flex flex-wrap gap-2">
      <WButton
        :semantic-type="SemanticType.SECONDARY"
        @click="running ? stop() : start()"
      >
        {{ running ? 'Pause sprinklers' : 'Run sprinklers' }}
      </WButton>

      <WButton
        :semantic-type="SemanticType.SECONDARY"
        @click="failNext = true"
      >
        Drop the next update
      </WButton>
    </div>

    <div class="h-96">
      <WLogViewer
        v-model:time="time"
        :entries="entries"
        :live="running"
        :error="error"
        :retrying="retrying"
        @retry="retry"
      >
        <template #title>
          <span class="font-semibold">Sprinkler run</span>
        </template>

        <template
          v-if="running && !error"
          #after
        >
          <span class="text-description">…</span>
        </template>
      </WLogViewer>
    </div>
  </div>
</template>

<script lang="ts" setup>
import {onBeforeUnmount, ref, shallowRef} from 'vue'

import type {LogEntry} from 'eco-vue-js/dist/components/LogViewer/types'
import {SemanticType} from 'eco-vue-js/dist/utils/SemanticType'

import WButton from 'eco-vue-js/dist/components/Button/WButton.vue'
import WLogViewer from 'eco-vue-js/dist/components/LogViewer/WLogViewer.vue'

const PLANTS = ['fern', 'orchid', 'monstera', 'pothos', 'calathea', 'ficus']

/** What the sprinklers write: plain progress to stdout, and their complaints to stderr. */
const nextEntry = (index: number): LogEntry => {
  const plant = PLANTS[index % PLANTS.length]
  const timestamp = new Date().toISOString()

  if (index % 7 === 6) return {timestamp, stream: 'stderr', message: `WARN nozzle over the ${ plant } is clogged, misting at half rate`}
  if (index % 11 === 10) return {timestamp, stream: 'stderr', message: `ERROR the ${ plant } tray overflowed, drain blocked`}

  return {timestamp, stream: 'stdout', message: `misting the ${ plant }: ${ 20 + (index * 7) % 30 } ml`}
}

const entries = shallowRef<LogEntry[]>([])
const time = ref(true)
const running = ref(false)
const error = ref(false)
const retrying = ref(false)
const failNext = ref(false)

let count = 0
let timer: ReturnType<typeof setInterval> | undefined

/** Each update brings one more line, unless it fails: then the lines wait for a retry. */
const update = () => {
  if (error.value) return

  if (failNext.value) {
    failNext.value = false
    error.value = true

    return
  }

  entries.value = entries.value.concat(nextEntry(count++))
}

const start = () => {
  running.value = true
  timer = setInterval(update, 700)
}

const stop = () => {
  running.value = false
  clearInterval(timer)
}

const retry = () => {
  retrying.value = true

  setTimeout(() => {
    retrying.value = false
    error.value = false
    update()
  }, 500)
}

onBeforeUnmount(stop)
</script>
```

<!-- @example-end -->

## API

<!-- @api WLogViewer -->

### WLogViewer

```ts
import WLogViewer from 'eco-vue-js/dist/components/LogViewer/WLogViewer.vue'
```

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `entries` | `LogEntry[]` | **required** | The log's lines, in order: `useTextLogEntries` and `useLogEntries` make them from a text or from entries that come a few at a time. |
| `loading` | `boolean` | — | The first lines are on their way. |
| `live` | `boolean` | — | More lines may come: no lines yet is not an empty log. |
| `error` | `boolean` | — | The lines failed to load: says so, with a button to try again, which emits `retry`. |
| `retrying` | `boolean` | — | The lines are being asked for again after failing: the retry button waits. |
| `downloadName` | `string` | — | Shows a download button, which saves the lines to a file of this name. |
| `flush` | `boolean` | — | In a section, the lines take its whole width and reach down to its bottom edge, under a line, rather than sitting in a box of their own inside it. |
| `levelPatterns` | `LogLevelPattern[]` | `DEFAULT_LOG_LEVEL_PATTERNS` | Colour a whole line with no colour of its own, and count it among the errors or warnings: the first that matches wins. |
| `wordPatterns` | `LogLevelPattern[]` | `DEFAULT_LOG_WORD_PATTERNS` | Colour words, rather than the whole line, in lines with no colour of their own. |
| `search` | `string` | `""` | The search, which highlights matches in the lines. |
| `filter` | `boolean` | `false` | Shows only the lines that match the search. |
| `wrap` | `boolean` | `true` | Wraps long lines; off, they scroll sideways. |
| `time` | `boolean` | `false` | Shows each line's time, for a log whose lines carry one. |
| `stream` | `LogStream \| null` | `null` | Shows only the lines of this stream; `null` shows them all. |
| `lines` | `LogLineRange \| null` | `null` | The picked lines, by number. Set from outside, as from a link, the log shows them once they are in. |

#### Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:search` | `(value: string)` | — |
| `update:filter` | `(value: boolean)` | — |
| `update:wrap` | `(value: boolean)` | — |
| `update:time` | `(value: boolean)` | — |
| `update:stream` | `(value: LogStream \| null)` | — |
| `update:lines` | `(value: LogLineRange \| null)` | — |
| `retry` | — | Asks for the lines again, after they failed to load. |

#### Slots

| Slot | Props | Description |
| --- | --- | --- |
| `title` | — | The start of the toolbar row, such as the log's name. |
| `toolbar` | — | Buttons after the log's own, at the end of the toolbar row. |
| `before` | — | Above the first line, lined up with the lines' text. |
| `after` | — | Under the last line, lined up with the lines' text, such as a sign that more lines are coming. |
| `notice` | — | Over the log's end, in place of the button to the end, such as a note on what comes next. |

<!-- @api-end -->
