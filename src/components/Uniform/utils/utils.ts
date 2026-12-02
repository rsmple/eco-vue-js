import {getAllScrollParents, getSmoothScrollBehavior, throttle} from '@/utils/utils'

export const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (!(value instanceof Object)) return false

  const prototype = Object.getPrototypeOf(value)

  return prototype === Object.prototype || prototype === null
}

/** Deep equality for form values: arrays by position, dates by time, a key set to `undefined` the same as a missing one. */
export const isSame = (value: unknown, other: unknown): boolean => {
  if (value instanceof Date && other instanceof Date) return value.getTime() === other.getTime()
  if (Array.isArray(value) && Array.isArray(other)) return value.length === other.length && value.every((item, index) => isSame(item, other[index]))
  if (isPlainObject(value) && isPlainObject(other)) {
    const keys = new Set([...Object.keys(value), ...Object.keys(other)])

    return [...keys].every(key => isSame(value[key], other[key]))
  }

  return value === other
}

const isInRect = (rect: DOMRect, top: number, bottom: number, left: number, right: number): boolean =>
  rect.top >= top && rect.bottom <= bottom && rect.left >= left && rect.right <= right

const isFullyVisible = (element: HTMLElement): boolean => {
  const rect = element.getBoundingClientRect()

  if (!isInRect(rect, 0, window.innerHeight, 0, window.innerWidth)) return false

  return getAllScrollParents(element).every(parent => {
    const parentRect = parent.getBoundingClientRect()

    return isInRect(rect, parentRect.top, parentRect.bottom, parentRect.left, parentRect.right)
  })
}

export const isEmpty = (value: unknown): boolean => Array.isArray(value)
  ? value.length === 0
  : value === undefined || value === null || value === ''

/** Whether a value differs from its initial one: with no initial value, whether it has one now. */
export const isChanged = (value: unknown, init: unknown): boolean => {
  if (init === undefined || init === null || (Array.isArray(init) && init.length === 0)) return !isEmpty(value)

  return !isSame(value, init)
}

export const scrollToValidator = throttle((element: HTMLElement): void => {
  if (isFullyVisible(element)) return

  element.scrollIntoView({
    behavior: getSmoothScrollBehavior(),
    block: 'center',
    inline: 'nearest',
  })
}, 300)

/** The keys of `newValueObj` that differ from `oldValueObj`, nested objects with only their changed keys unless their key is in `fullKeys`. */
export const getChangedPayload = <Result>(newValueObj: NonNullable<unknown>, oldValueObj: NonNullable<unknown>, fullKeys: Set<unknown> | undefined): Result => {
  const result: Result = {} as Result

  for (const key of Object.keys(newValueObj)) {
    const newValue = newValueObj[key as keyof typeof newValueObj] as unknown
    const oldValue = oldValueObj[key as keyof typeof oldValueObj] as unknown
    if (newValue instanceof Date && oldValue instanceof Date) {
      if (newValue.getTime() !== oldValue.getTime()) result[key as keyof Result] = newValueObj[key as keyof typeof newValueObj]
    } else if (Array.isArray(newValue) && Array.isArray(oldValue)) {
      if (!isSame(newValue, oldValue)) result[key as keyof Result] = newValueObj[key as keyof typeof newValueObj]
    } else if (newValue instanceof Object && oldValue instanceof Object) {
      const changed = getChangedPayload<NonNullable<unknown> & Result[keyof Result]>(newValue, oldValue, undefined)
      if (Object.keys(changed).length) result[key as keyof Result] = fullKeys?.has(key)
        ? newValue as Result[keyof Result]
        : changed
    } else if (newValue !== oldValue) {
      result[key as keyof Result] = newValueObj[key as keyof typeof newValueObj]
    }
  }

  return result
}