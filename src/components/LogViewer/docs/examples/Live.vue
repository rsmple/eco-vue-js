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
