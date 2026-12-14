import type {LogEntry} from '@/components/LogViewer/types'

import {type MaybeRefOrGetter, type ShallowRef, shallowRef, toValue, watch} from 'vue'

import {normalizeLogEntries, textToLogEntries} from '@/components/LogViewer/models/models'

export {
  DEFAULT_LOG_LEVEL_PATTERNS,
  DEFAULT_LOG_WORD_PATTERNS,
  formatLineHash,
  formatLogTime,
  logEntryToText,
  normalizeLogEntries,
  parseLineHash,
  textToLogEntries,
} from '@/components/LogViewer/models/models'

/**
 * The lines of a plain-text log that is fetched whole each time and grows at its end. When the new text goes on from
 * the last one, only the added part is split: the lines before it keep their objects, so they do not render again.
 */
export const useTextLogEntries = (text: MaybeRefOrGetter<string | null | undefined>): ShallowRef<LogEntry[]> => {
  const entries = shallowRef<LogEntry[]>([])
  let previous = ''
  // How many entries the last line, not ended yet, gave: one line can give more than one.
  let tailCount = 0

  /** The entries of `text`, its last line, which may not be finished, split apart. */
  const parse = (text: string): LogEntry[] => {
    const tailStart = text.lastIndexOf('\n') + 1
    const tail = textToLogEntries(text.slice(tailStart))

    tailCount = tail.length

    return textToLogEntries(text.slice(0, tailStart)).concat(tail)
  }

  watch(() => toValue(text) ?? '', value => {
    if (value === previous) return

    if (previous && value.startsWith(previous)) {
      // The last line may have been cut off mid-way: it is split again with what came after it.
      const from = previous.lastIndexOf('\n') + 1
      const kept = entries.value.slice(0, entries.value.length - tailCount)

      entries.value = kept.concat(parse(value.slice(from)))
    } else {
      entries.value = parse(value)
    }

    previous = value
  }, {immediate: true})

  return entries
}

/**
 * Entries fetched a few at a time and added to the end of the list. When the new list goes on from the last one,
 * only the added entries are read: the lines before them keep their objects, so they do not render again.
 */
export const useLogEntries = (source: MaybeRefOrGetter<LogEntry[] | null | undefined>): ShallowRef<LogEntry[]> => {
  const entries = shallowRef<LogEntry[]>([])
  let previous: LogEntry[] = []

  watch(() => toValue(source) ?? [], value => {
    if (value === previous) return

    const goesOn = previous.length && value.length >= previous.length && value[0] === previous[0] && value[previous.length - 1] === previous[previous.length - 1]

    entries.value = goesOn
      ? entries.value.concat(normalizeLogEntries(value.slice(previous.length)))
      : normalizeLogEntries(value)

    previous = value
  }, {immediate: true})

  return entries
}
