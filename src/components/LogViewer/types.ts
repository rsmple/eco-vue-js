export type LogStream = 'stdout' | 'stderr'

/** One line of a log. `timestamp` is an ISO date; without it the viewer leaves out the time column. */
export type LogEntry = {
  timestamp?: string
  stream?: LogStream
  message: string
}

/** What a line reports, for going through a log's errors and warnings. */
export type LogLevel = 'error' | 'warning'

/**
 * Colours a whole line when its message matches: the first pattern that matches wins, and an empty class leaves it plain.
 * `level` counts the line among the log's errors or warnings, also when it keeps the tool's own colours.
 */
export type LogLevelPattern = [pattern: RegExp, className: string, level?: LogLevel]

/** Lines picked by their numbers, from 1, `start` to `end` both in. */
export type LogLineRange = {
  start: number
  end: number
}
