import type {LogEntry, LogLevelPattern, LogLineRange} from '../types'

import {getIntl} from '@/utils/locale'

import {type LogStyleRun, type LogTextStyle, stripAnsi} from './ansi'

/** A run of a part that has one style from the line's escape codes, or none. */
export type LogTextPiece = {
  text: string
  style?: LogTextStyle
  className?: string
}

export type LogTextPart = {
  text: string
  match: boolean
  active: boolean
  /** The part cut where the line's escape codes change its style; only when some of it has one. */
  pieces?: LogTextPiece[]
}

/** A level word, as loggers write them: these never start a variable's line. */
const LEVEL_WORDS = 'CRITICAL|ERROR|FATAL|PANIC|WARN|WARNING|INFO|DEBUG|TRACE'

export const DEFAULT_LOG_LEVEL_PATTERNS: LogLevelPattern[] = [
  // A variable listed as `NAME: value` or `NAME=value` keeps its plain colour, whatever its value says.
  [new RegExp(`^(?!(?:${ LEVEL_WORDS })\\b)[A-Z][A-Z0-9_]*(?:: |=)`), ''],
  // Critical is also a severity, as in a report's severities: it marks an error only as the line's level.
  [/^(?:\S*\d:\d\d\S*\s+)?\[?CRITICAL\b|\[CRITICAL\]|\blevel=critical\b/i, 'tone-negative text-tone', 'error'],
  [/\b(error|fatal|failed|failure|exception|traceback|panic|denied)\b|\w+Error:/i, 'tone-negative text-tone', 'error'],
  // The short levels of loggers such as zerolog, which Go tools write: in capitals only, as a word of their own.
  [/\b(?:ERR|FTL)\b/, 'tone-negative text-tone', 'error'],
  [/\b(warn|warning|deprecated)\b/i, 'tone-warning text-tone', 'warning'],
  [/\bWRN\b/, 'tone-warning text-tone', 'warning'],
  [/\b(DEBUG|TRACE)\b/, 'text-description'],
]

/**
 * Colours words in a line that has no colour of its own, neither a level colour nor the tool's: the level a logger
 * writes, so the level column reads at a glance, and a success. The first pattern to match a word wins.
 */
export const DEFAULT_LOG_WORD_PATTERNS: LogLevelPattern[] = [
  [/\b(?:CRITICAL|FATAL|PANIC|ERROR|ERR|FTL|CRT)\b/, 'tone-negative text-tone'],
  [/\b(?:WARNING|WARN|WRN)\b/, 'tone-warning text-tone'],
  [/\b(?:INFO|INF)\b/, 'tone-info text-tone'],
  [/\b(?:DEBUG|DBG|TRACE|TRC)\b/, 'text-description'],
  // Not a field that says whether it succeeded, as in `success=false`.
  [/\b(?:success(?:ful(?:ly)?)?|succeed(?:ed)?)\b(?![=:]\s*(?:false|0)\b)/i, 'tone-positive text-tone'],
]

/**
 * Where the words that `patterns` match are, in order and apart: a word overlapping one found before it is left out.
 * The patterns are made global here, so they may be written without the flag.
 */
export const findWordRuns = (text: string, patterns: LogLevelPattern[]): LogStyleRun[] => {
  const runs: LogStyleRun[] = []

  for (const [pattern, className] of patterns) {
    if (!className) continue

    const global = pattern.global ? pattern : new RegExp(pattern.source, `${ pattern.flags }g`)

    for (const match of text.matchAll(global)) {
      const start = match.index
      const end = start + match[0].length

      if (end > start && !runs.some(run => run.start < end && start < run.end)) runs.push({start, end, className})
    }
  }

  return runs.sort((a, b) => a.start - b.start)
}

/** A progress bar, drawn with the usual fill characters, and its percentage: `[----->____] 8.21%`. */
const PROGRESS_BAR = /\[[-=#>_.~*|<█▉▊▋▌▍▎▏░▒▓■□ ]{8,}\] *\d{1,3}(?:\.\d+)? ?%/g

/** A date and time stuck to the text before it: the next log line, when the bar wrote no newline after itself. */
const GLUED_TIMESTAMP = /(?<=\S)(?=\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2})/

/** A counter that ends a text, such as `12.10 MiB / 147.35 MiB `: what a progress bar often starts with. */
const PROGRESS_COUNTER = /(?:\d+(?:\.\d+)? ?[A-Za-z]*\s*\/\s*)?\d+(?:\.\d+)? ?[A-Za-z]*\s*$/

/** Matches text shaped like `text`, its numbers and the width of its spaces free: one frame's lead matches the next. */
const toShape = (text: string): string => text
  .split(/\d+(?:\.\d+)?/)
  .map(part => part.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&').replace(/ +/g, ' +'))
  .join('\\d+(?:\\.\\d+)?')

/**
 * Keeps the last frame of a progress bar written over and over on one line. Away from a terminal, some tools redraw
 * without a carriage return, so every state is left on the line, as in some download progress.
 */
export const collapseProgress = (line: string): string[] => {
  const bars = Array.from(line.matchAll(PROGRESS_BAR))

  if (bars.length < 2) return [line]

  const first = bars[0]
  const previous = bars[bars.length - 2]
  const last = bars[bars.length - 1]

  const lead = line.slice(0, first.index)
  const gapStart = previous.index + previous[0].length
  const gap = line.slice(gapStart, last.index)

  // The line opens with the first frame, or every frame repeats its lead: the last frame starts where its lead does.
  const sameLead = gap.match(new RegExp(`${ toShape(lead) }$`))

  // Otherwise text before the first frame stays, and each frame is taken to start with its counter, when it has one.
  const collapsed = sameLead
    ? line.slice(gapStart + (sameLead.index ?? 0))
    : line.slice(0, lead.length - (lead.match(PROGRESS_COUNTER)?.[0].length ?? 0)) + line.slice(last.index - (gap.match(PROGRESS_COUNTER)?.[0].length ?? 0))

  return collapsed.split(GLUED_TIMESTAMP)
}

/**
 * Splits a plain-text log into lines, as a terminal would show them: a carriage return starts its line over, so a
 * progress bar redrawn in place reads as its last state, and the empty line after the final newline is dropped. A bar
 * redrawn with no carriage return at all is cut to its last state too, and a log line stuck to its end goes on a line
 * of its own.
 */
export const textToLogEntries = (text: string): LogEntry[] => {
  if (!text) return []

  const lines = text.split('\n')

  if (lines[lines.length - 1] === '') lines.pop()

  return lines.flatMap(line => lineToMessages(line).map(message => ({message})))
}

/** One line as a terminal would show it: what follows its last carriage return, a run-on progress bar cut down. */
const lineToMessages = (line: string): string[] => {
  const carriage = line.lastIndexOf('\r', line.length - 2)

  return collapseProgress((carriage === -1 ? line : line.slice(carriage + 1)).replace(/\r$/, ''))
}

/** Entries that came one per line, made to read as `textToLogEntries` makes text read; a split keeps the time and stream. */
export const normalizeLogEntries = (entries: LogEntry[]): LogEntry[] => entries.flatMap(entry => {
  const messages = lineToMessages(entry.message)

  return messages.length === 1 && messages[0] === entry.message ? [entry] : messages.map(message => ({...entry, message}))
})

/** Where `query`, already lower-case, starts in `text`, case ignored; matches do not overlap. */
export const findMatches = (text: string, query: string): number[] => {
  if (!query) return []

  const starts: number[] = []
  const lowerText = text.toLowerCase()
  let index = lowerText.indexOf(query)

  while (index !== -1) {
    starts.push(index)
    index = lowerText.indexOf(query, index + query.length)
  }

  return starts
}

/** Cuts `text` into the plain runs and the matches at `starts`, each `length` long; `activeStart` marks one match. */
export const splitByMatches = (text: string, starts: number[], length: number, activeStart?: number): LogTextPart[] => {
  if (!starts.length) return [{text, match: false, active: false}]

  const parts: LogTextPart[] = []
  let position = 0

  for (const start of starts) {
    if (start > position) parts.push({text: text.slice(position, start), match: false, active: false})
    parts.push({text: text.slice(start, start + length), match: true, active: start === activeStart})
    position = start + length
  }

  if (position < text.length) parts.push({text: text.slice(position), match: false, active: false})

  return parts
}

/**
 * Cuts each of `parts` into pieces where the styles of `runs` start and end. A match stays one part, so it is marked
 * as one, whatever colours it spans. Runs are in order and do not overlap, as `parseAnsi` gives them.
 */
export const applyStyleRuns = (parts: LogTextPart[], runs: LogStyleRun[]): LogTextPart[] => {
  if (!runs.length) return parts

  let offset = 0
  let runIndex = 0

  return parts.map(part => {
    const pieces: LogTextPiece[] = []
    const end = offset + part.text.length
    let position = offset

    while (position < end) {
      while (runIndex < runs.length && runs[runIndex].end <= position) runIndex++

      const run = runs[runIndex]
      const inRun = run !== undefined && run.start <= position
      const next = Math.min(end, inRun ? run.end : run?.start ?? end)

      pieces.push({text: part.text.slice(position - offset, next - offset), style: inRun ? run.style : undefined, className: inRun ? run.className : undefined})
      position = next
    }

    offset = end

    return pieces.some(piece => piece.style || piece.className) ? {...part, pieces} : part
  })
}

/** Lines in a link, as `#L12` or `#L12-L20`; anything else is none. */
export const parseLineHash = (hash: string): LogLineRange | null => {
  const match = /^#L(\d+)(?:-L?(\d+))?$/.exec(hash)

  if (!match) return null

  const first = Number(match[1])
  const second = match[2] === undefined ? first : Number(match[2])

  if (!first || !second) return null

  return {start: Math.min(first, second), end: Math.max(first, second)}
}

export const formatLineHash = (range: LogLineRange): string => range.start === range.end ? `#L${ range.start }` : `#L${ range.start }-L${ range.end }`

/** A line as text to copy or save: its escape codes are left out, as the viewer leaves them. */
export const logEntryToText = (entry: LogEntry, withTime = true): string => {
  const message = stripAnsi(entry.message)

  return withTime && entry.timestamp ? `${ entry.timestamp } ${ message }` : message
}

/** A line's time of day, to the millisecond, in the locale set with `setLocale`; a time that does not parse shows as it came. */
export const formatLogTime = (timestamp: string | Date | undefined): string => {
  if (!timestamp) return ''

  const date = new Date(timestamp)

  if (Number.isNaN(date.getTime())) return String(timestamp)

  return getIntl('logTime', locale => new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    fractionalSecondDigits: 3,
    hourCycle: 'h23',
  })).format(date)
}
