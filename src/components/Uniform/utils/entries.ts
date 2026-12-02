import type {InvalidatePayload, UniformValidate, ValidateResponse} from '../types'

import {type ComputedRef, type Ref, onScopeDispose} from 'vue'

export type FieldKey = string | number

/** The fields inside a level, or the level's own states, kept from the forms above. */
export const HIDE_CHANGES = 1
export const HIDE_VALUE = 2
export const HIDE_ERROR = 4

/**
 * A level of a form as the helpers below see it: the field it edits in the level above. Each nested WUniform is one,
 * and only adds its field to the path the fields inside it take to the form that keeps the model.
 */
export type UniformNode = {
  readonly parent: UniformNode | undefined
  readonly owner: UniformOwner
  /** `HIDE_*` flags: states of the fields inside that the forms above do not see. */
  readonly hide: number
  field(): unknown
  title(): string | undefined
  fullPayload(): boolean
}

/**
 * What reports its states to the form: a field, a form with its own model inside another form, the order of the items
 * of an array, or the states a form is given while its fields are not mounted.
 */
export type UniformEntry = {
  node: UniformNode
  /** A field or a form with its own model: it validates and takes errors for its whole level. */
  terminal: boolean
  hasChanges: () => boolean
  hasValue: () => boolean | null
  hasShownError: () => boolean
  isValid: () => boolean
  validate: UniformValidate
  /** Takes the errors at the level above its own. */
  invalidate: (payload: InvalidatePayload) => void
  getInvalidatePayload: () => InvalidatePayload | undefined
  prepareMessage: (onlyChanged?: boolean) => (message: string) => void
}

/** The form that keeps the model, or that is saved on its own: the fields inside it report to it. */
export type UniformOwner = {
  node: UniformNode
  entries: Set<UniformEntry>
  /** The form's own copy of the model. */
  value?: () => unknown
  init?: () => unknown
  /** Writes into the form's own copy, or emits the change from the topmost form. Unset when the form writes to the form above it. */
  write?: (fields: FieldKey[], value: unknown) => Promise<void> | void
  initModel?: (value?: unknown) => void
  /**
   * Takes the value at the path of keys as the initial one, leaving the rest as it is; with `setModel`, sets it in the
   * model too. Unset when the form takes it in the form above.
   */
  initPath?: (fields: FieldKey[], value: unknown, setModel: boolean) => void
  /** Counts the times the form replaced its own copy, dropping the changes. */
  reset?: Ref<number>
  skeleton?: ComputedRef<boolean>
  submit?: () => Promise<boolean>
  submitting?: Ref<boolean>
}

export const noop = (): void => void 0

/** An entry that only reports the states it is given, with nothing to validate. */
export const stateEntry = (node: UniformNode, states: Partial<Pick<UniformEntry, 'hasChanges' | 'hasValue' | 'hasShownError'>>): UniformEntry => ({
  node,
  terminal: false,
  hasChanges: () => false,
  hasValue: () => null,
  hasShownError: () => false,
  isValid: () => true,
  validate: () => undefined,
  invalidate: noop,
  getInvalidatePayload: () => undefined,
  prepareMessage: () => noop,
  ...states,
})

/** Adds the entry to the form, and to the tab it is in, until the scope it is made in ends. */
export const addEntry = (owner: UniformOwner, entry: UniformEntry, tab: ((entry: UniformEntry) => () => void) | undefined): void => {
  const entries = owner.entries

  entries.add(entry)

  const removeFromTab = tab?.(entry)

  onScopeDispose(() => {
    entries.delete(entry)
    removeFromTab?.()
  })
}

/** The level right under `node` on the way up from `from`. */
export const childUnder = (from: UniformNode, node: UniformNode): UniformNode | undefined => {
  for (let item: UniformNode | undefined = from; item; item = item.parent) {
    if (item.parent === node) return item
  }

  return undefined
}

/** The entry is inside the level, and no level between them hides its `hide` states. */
export const isInside = (entry: UniformEntry, node: UniformNode, hide: number): boolean => {
  if (entry.node === node) return true

  for (let item = entry.node.parent; item; item = item.parent) {
    if (item === node) return true
    if (item.hide & hide) return false
  }

  return false
}

const entriesInside = (node: UniformNode, hide = 0): UniformEntry[] => {
  const result: UniformEntry[] = []

  for (const entry of node.owner.entries) {
    if (isInside(entry, node, hide)) result.push(entry)
  }

  return result
}

export const hasChangesAt = (node: UniformNode): boolean => entriesInside(node, HIDE_CHANGES).some(entry => entry.hasChanges())

export const hasShownErrorAt = (node: UniformNode): boolean => entriesInside(node, HIDE_ERROR).some(entry => entry.hasShownError())

export const isValidAt = (node: UniformNode): boolean => entriesInside(node).every(entry => entry.isValid())

/** `null` when no field inside has a say, `false` when one lacks its value, `true` when one has it and none lacks it. */
export const hasValueAt = (node: UniformNode): boolean | null => {
  let result: boolean | null = null

  for (const entry of entriesInside(node, HIDE_VALUE)) {
    const value = entry.hasValue()

    if (value === false) return false
    if (value === true) result = true
  }

  return result
}

/** Groups the entries by the level right under `node` they are in, in the order of the entries. */
const groupUnder = (node: UniformNode, entries: UniformEntry[]): Map<UniformNode, UniformEntry[]> => {
  const groups = new Map<UniformNode, UniformEntry[]>()

  for (const entry of entries) {
    const child = childUnder(entry.node, node)

    if (!child) continue

    const group = groups.get(child)

    if (group) group.push(entry)
    else groups.set(child, [entry])
  }

  return groups
}

const terminalOf = (child: UniformNode, group: UniformEntry[]): UniformEntry | undefined => group.find(entry => entry.terminal && entry.node === child)

const validateLevel = (node: UniformNode, entries: UniformEntry[], silent?: boolean, includeMessage?: boolean, onlyChanged?: boolean): ValidateResponse => {
  const message: ValidateResponse[] = []

  for (const [child, group] of groupUnder(node, entries)) {
    const terminal = terminalOf(child, group)
    const result = terminal
      ? terminal.validate(silent, includeMessage, onlyChanged)
      : validateLevel(child, group, silent, includeMessage, onlyChanged)

    if (result) message.push(result)
  }

  return includeMessage && message.length ? {title: node.title(), message} : undefined
}

/** Validates the fields inside, with their messages grouped by the forms they are in. */
export const validateAt: (node: UniformNode, ...args: Parameters<UniformValidate>) => ValidateResponse = (node, silent, includeMessage, onlyChanged) => {
  const entries = entriesInside(node).filter(entry => !onlyChanged || (isInside(entry, node, HIDE_CHANGES) && entry.hasChanges()))

  return validateLevel(node, entries, silent, includeMessage, onlyChanged)
}

const invalidateLevel = (node: UniformNode, payload: InvalidatePayload, entries: UniformEntry[]): void => {
  const field = node.field()
  const message = field !== undefined && payload instanceof Object
    ? payload[field as keyof InvalidatePayload] as InvalidatePayload | undefined
    : payload

  if (!message) return

  for (const [child, group] of groupUnder(node, entries)) {
    const terminal = terminalOf(child, group)

    if (terminal) terminal.invalidate(message)
    else invalidateLevel(child, message, group)
  }
}

/** Shows the server errors on the fields inside. Takes them at the level above `node`, as each level takes its own key. */
export const invalidateAt = (node: UniformNode, payload: InvalidatePayload): void => invalidateLevel(node, payload, entriesInside(node))

const getInvalidatePayloadLevel = (node: UniformNode, entries: UniformEntry[]): InvalidatePayload | undefined => {
  const merged: Record<string | number, InvalidatePayload> = {}
  let hasContent = false

  for (const [child, group] of groupUnder(node, entries)) {
    const terminal = terminalOf(child, group)
    const payload = terminal ? terminal.getInvalidatePayload() : getInvalidatePayloadLevel(child, group)

    if (payload === undefined) continue

    const field = child.field() as string | number | undefined

    if (field !== undefined) {
      merged[field] = payload
      hasContent = true
    } else if (payload instanceof Object && !Array.isArray(payload)) {
      Object.assign(merged, payload)
      hasContent = true
    }
  }

  return hasContent ? merged : undefined
}

export const getInvalidatePayloadAt = (node: UniformNode): InvalidatePayload | undefined => getInvalidatePayloadLevel(node, entriesInside(node))

/** Picks the fields `showMessage` would show the message on now, and returns the function that shows it on them later. */
export const prepareMessageAt = (node: UniformNode, onlyChanged?: boolean, fields?: string[]): (message: string) => void => {
  const list: ((message: string) => void)[] = []

  for (const entry of entriesInside(node)) {
    if (!entry.terminal || entry.node === node) continue
    if (fields && !fields.includes(String(childUnder(entry.node, node)?.field()))) continue

    list.push(entry.prepareMessage(onlyChanged))
  }

  return message => list.forEach(show => show(message))
}

export const getFieldChangedAt = (node: UniformNode, field: string): boolean => {
  if (node.field() === field) return hasChangesAt(node)

  return entriesInside(node, HIDE_CHANGES).some(entry => {
    for (let item: UniformNode | undefined = entry.node; item && item !== node; item = item.parent) {
      if (item.field() === field) return entry.hasChanges()
    }

    return false
  })
}

/** Keys of the levels right under `node` that match `test` for any entry inside them. */
export const keysUnder = (node: UniformNode, test: (entry: UniformEntry, child: UniformNode) => boolean): Set<unknown> => {
  const result = new Set<unknown>()

  for (const entry of entriesInside(node)) {
    const child = childUnder(entry.node, node)

    if (child && test(entry, child)) result.add(child.field())
  }

  return result
}
