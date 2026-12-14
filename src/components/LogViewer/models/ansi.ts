/**
 * ANSI escape codes, as tools write them to colour a terminal: `ESC[32mINF ESC[0m`. The viewer shows the colours and
 * leaves the codes out, so search, copy and level colours see the text alone.
 */

/** Inline styles for a run of text, in the shape Vue's `style` binding takes. */
export type LogTextStyle = Record<string, string>

/** Where a style starts and ends in the text with its codes taken out. */
export type LogStyleRun = {
  start: number
  end: number
  style?: LogTextStyle
  className?: string
}

export type LogMessage = {
  text: string
  runs: LogStyleRun[]
}

/**
 * Every escape sequence a terminal acts on: CSI (colours, cursor moves, line erases), OSC (titles, links) ended by BEL
 * or ST, and the two-byte ones. Only colours are kept: the rest mean nothing in a list of lines.
 */
 
const ESCAPE_SEQUENCE = /\x1b(?:\[([0-?]*)[ -/]*([@-~])|\][^\x07\x1b]*(?:\x07|\x1b\\)?|[ -/]*[0-~])/g

const ESCAPE = '\x1b'

/**
 * A colour kept readable on the log's surface, darkened in light mode and lightened in dark, as the kit's tones are:
 * a tool picks its colours for a black terminal, where yellow on white or blue on black would be lost.
 */
const readable = (color: string): string => `light-dark(oklch(from ${ color } min(l, 0.53) c h), oklch(from ${ color } max(l, 0.72) c h))`

const DESCRIPTION = 'var(--w-text-description)'
const GRAY = 'var(--color-data-gray)'
const MAGENTA = 'var(--color-data-fuchsia)'
const CYAN = 'var(--color-data-cyan)'

/**
 * The 16 basic colours, as text colours. Red, green, yellow and blue take the kit's tones, so a tool's error reads as
 * the app's errors do; black and its bright form, which tools use for times and other quiet parts, take the
 * description colour; white keeps the text's own colour, which is what a tool means by it on a dark terminal.
 */
const BASIC_TEXT: (string | undefined)[] = [
  DESCRIPTION,
  readable('var(--w-negative)'),
  readable('var(--w-positive)'),
  readable('var(--w-warning)'),
  readable('var(--w-info)'),
  readable(MAGENTA),
  readable(CYAN),
  undefined,
]

/** The 16 basic colours, as fills: black and white, either of which would hide the text on one mode, both take gray. */
const BASIC_FILL: string[] = [
  GRAY,
  'var(--w-negative)',
  'var(--w-positive)',
  'var(--w-warning)',
  'var(--w-info)',
  MAGENTA,
  CYAN,
  GRAY,
]

/** The level of each step of the 6×6×6 cube in the 256-colour palette. */
const CUBE = [0, 95, 135, 175, 215, 255]

/** A 256-colour palette entry as `rgb()`, for 16 and up. */
const paletteColor = (index: number): string => {
  if (index >= 232) {
    const level = 8 + (index - 232) * 10

    return `rgb(${ level } ${ level } ${ level })`
  }

  const cube = index - 16

  return `rgb(${ CUBE[Math.floor(cube / 36)] } ${ CUBE[Math.floor(cube / 6) % 6] } ${ CUBE[cube % 6] })`
}

type State = {
  color?: string
  fill?: string
  bold?: boolean
  dim?: boolean
  italic?: boolean
  underline?: boolean
  strike?: boolean
}

const toStyle = (state: State): LogTextStyle | null => {
  const style: LogTextStyle = {}

  if (state.color) style.color = state.color
  if (state.fill) style['background-color'] = `color-mix(in oklab, ${ state.fill } 30%, transparent)`
  if (state.bold) style['font-weight'] = 'bold'
  if (state.dim) style.opacity = '0.7'
  if (state.italic) style['font-style'] = 'italic'

  const lines = [state.underline && 'underline', state.strike && 'line-through'].filter(Boolean)

  if (lines.length) style['text-decoration-line'] = lines.join(' ')

  return Object.keys(style).length ? style : null
}

/**
 * Reads an extended colour, `5;n` or `2;r;g;b`, from `codes` at `index`: the codes it took and the colour, as a text
 * colour or a fill. A palette entry under 16 is one of the basic colours.
 */
const readExtended = (codes: number[], index: number, fill: boolean): [taken: number, color: string | undefined] => {
  if (codes[index] === 5) {
    const value = codes[index + 1]

    if (value === undefined || value > 255) return [2, undefined]
    if (value < 16) return [2, (fill ? BASIC_FILL : BASIC_TEXT)[value % 8]]

    return [2, fill ? paletteColor(value) : readable(paletteColor(value))]
  }

  if (codes[index] === 2) {
    const [red, green, blue] = codes.slice(index + 1, index + 4)

    if (blue === undefined) return [4, undefined]

    const color = `rgb(${ red } ${ green } ${ blue })`

    return [4, fill ? color : readable(color)]
  }

  return [1, undefined]
}

/** Applies one SGR sequence, its codes as written: an empty one resets, as `ESC[m` does. */
const applyCodes = (state: State, params: string): State => {
  const codes = params ? params.split(/[;:]/).map(code => code === '' ? 0 : Number(code)) : [0]
  let next = {...state}

  for (let index = 0; index < codes.length; index++) {
    const code = codes[index]

    if (code === 0) next = {}
    else if (code === 1) next.bold = true
    else if (code === 2) next.dim = true
    else if (code === 3) next.italic = true
    else if (code === 4) next.underline = true
    else if (code === 9) next.strike = true
    else if (code === 22) next.bold = next.dim = false
    else if (code === 23) next.italic = false
    else if (code === 24) next.underline = false
    else if (code === 29) next.strike = false
    else if (code >= 30 && code <= 37) next.color = BASIC_TEXT[code - 30]
    else if (code >= 90 && code <= 97) next.color = BASIC_TEXT[code - 90]
    else if (code === 39) next.color = undefined
    else if (code >= 40 && code <= 47) next.fill = BASIC_FILL[code - 40]
    else if (code >= 100 && code <= 107) next.fill = BASIC_FILL[code - 100]
    else if (code === 49) next.fill = undefined
    else if (code === 38 || code === 48) {
      const [taken, color] = readExtended(codes, index + 1, code === 48)

      if (code === 38) next.color = color
      else next.fill = color

      index += taken
    }
    // Inverse, blink, fonts and the rest are left out: a log has no use for them.
  }

  return next
}

/** A message's text, its escape codes taken out, and the styles they gave its parts. */
export const parseAnsi = (message: string): LogMessage => {
  if (!message.includes(ESCAPE)) return {text: message, runs: []}

  const runs: LogStyleRun[] = []
  let text = ''
  let state: State = {}
  let style = toStyle(state)
  let position = 0

  const append = (chunk: string) => {
    if (!chunk) return

    if (style) runs.push({start: text.length, end: text.length + chunk.length, style})

    text += chunk
  }

  for (const match of message.matchAll(ESCAPE_SEQUENCE)) {
    append(message.slice(position, match.index))
    position = match.index + match[0].length

    if (match[2] === 'm') {
      state = applyCodes(state, match[1])
      style = toStyle(state)
    }
  }

  append(message.slice(position))

  return {text, runs}
}

/** A message with its escape codes taken out. */
export const stripAnsi = (message: string): string => message.includes(ESCAPE) ? message.replace(ESCAPE_SEQUENCE, '') : message
