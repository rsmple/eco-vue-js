import {type ComputedRef, computed, shallowRef, toRaw, watch} from 'vue'

import {type UniformEntry, type UniformNode, addEntry, noop} from './entries'
import {isSame} from './utils'

export type UniformList = {
  /** The items by their keys, which stay with an item while it is in the array. */
  modelValueList: ComputedRef<Record<string, unknown>>
  /** The initial value of the item now at `index`: of the item it is, not of the one that was at its index. */
  initOf: (index: number) => unknown
}

type ListNode = UniformNode & {
  value(): unknown
  init(): unknown
}

// Keys for the items of an array model. Not useId: the list is made while some component renders, and taking an id
// from it shifts the ids of the fields after it between the server and the client.
let itemKey = 0

/**
 * The state of a level that edits an array. Made only once the level holds an array, so the levels that only lead to
 * a field have none of it.
 */
export const createUniformList = (node: ListNode, tab: ((entry: UniformEntry) => () => void) | undefined): UniformList => {
  // Each item keeps its key while it stays in the array, in any position. An item put in place of another one, as a
  // field of the item does on a change of a primitive or of the whole item, takes over the key of the one it replaced.
  const listEntries = computed<{key: string, item: unknown}[]>(previous => {
    const currentValue = node.value()

    if (!Array.isArray(currentValue)) return []

    const previousList = previous ?? []
    const previousIndexes = new Map<unknown, number[]>()

    previousList.forEach((entry, index) => {
      const raw = toRaw(entry.item)
      const indexes = previousIndexes.get(raw)

      if (indexes) indexes.push(index)
      else previousIndexes.set(raw, [index])
    })

    const taken = new Set<number>()
    const keys: (string | undefined)[] = currentValue.map(item => {
      const index = previousIndexes.get(toRaw(item))?.shift()

      if (index === undefined) return undefined

      taken.add(index)

      return previousList[index]!.key
    })

    return currentValue.map((item, index) => {
      let key = keys[index]

      if (key === undefined) {
        const replaced = previousList[index]

        key = replaced && !taken.has(index) && !keys.includes(replaced.key) ? replaced.key : `item-${ itemKey++ }`
      }

      return {key, item}
    })
  })

  const modelValueList = computed<Record<string, unknown>>(() => Object.fromEntries(listEntries.value.map(entry => [entry.key, entry.item])))

  // The index in the initial array of the item with the key. Taken by position whenever the model is the initial one,
  // and kept while the model differs from it, so a removed or moved item does not change the initial value of the rest.
  const initIndexByKey = shallowRef<Map<string, number>>()

  watch(() => node.init(), init => {
    if (!Array.isArray(init)) {
      initIndexByKey.value = undefined
      return
    }

    const current = initIndexByKey.value

    initIndexByKey.value = current && !isSame(node.value(), init)
      ? new Map([...current].filter(([, index]) => index < init.length))
      : new Map(listEntries.value.slice(0, init.length).map((entry, index) => [entry.key, index]))
  }, {flush: 'sync', immediate: true})

  const initOf = (index: number): unknown => {
    const init = node.init()
    const indexByKey = initIndexByKey.value

    if (!Array.isArray(init) || !indexByKey) return (init as unknown[] | undefined)?.[index]

    const key = listEntries.value[index]?.key
    const initIndex = key === undefined ? undefined : indexByKey.get(key)

    return initIndex === undefined ? undefined : init[initIndex]
  }

  // The fields inside report the changes of the items; adding, removing or moving an item is the array's own change.
  const hasChanges = computed(() => {
    const value = node.value()

    if (!Array.isArray(value)) return false

    const init = node.init()

    return !isSame(value, Array.isArray(init) ? init : [])
  })

  addEntry(node.owner, {
    node,
    terminal: false,
    hasChanges: () => hasChanges.value,
    hasValue: () => null,
    hasShownError: () => false,
    isValid: () => true,
    validate: () => undefined,
    invalidate: noop,
    getInvalidatePayload: () => undefined,
    prepareMessage: () => noop,
  }, tab)

  return {modelValueList, initOf}
}
