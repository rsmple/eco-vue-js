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
