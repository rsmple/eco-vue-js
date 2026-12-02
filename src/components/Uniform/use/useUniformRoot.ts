import type {UniformLink} from '../utils/link'

import {type Ref, computed, nextTick, provide, ref, shallowReactive, watch} from 'vue'

import {useLayerBusy, useLayerChanges} from '@/utils/Overlay'

import {useUniformSubmit} from './useUniformSubmit'

import {type FieldKey, type UniformEntry, type UniformOwner, keysUnder} from '../utils/entries'
import {wUniformStepperController} from '../utils/injection'
import {getChangedPayload, isPlainObject, isSame} from '../utils/utils'

const copyItem = <Value>(value: Value): Value => Array.isArray(value)
  ? value.map(copyItem) as Value
  : value instanceof Date
    ? new Date(value) as Value
    : value instanceof Object
      ? Object.keys(value).reduce<Value>((result, key) => {
        result[key as keyof Value] = copyItem(value[key as keyof Value])
        return result
      }, {} as Value)
      : value

/**
 * Takes `next` as the new model, keeping the parts of `current` that differ from `init` — the changes not saved yet.
 * Objects are merged key by key; a changed array or value is kept whole.
 */
const keepChanges = <Value>(next: Value, current: Value, init: Value): Value => {
  if (isSame(current, init)) return next

  if (isPlainObject(next) && isPlainObject(current) && isPlainObject(init)) {
    const result: Record<string, unknown> = {...next}

    for (const key of Object.keys(current)) {
      result[key] = keepChanges(next[key], current[key], init[key])
    }

    return result as Value
  }

  return current
}

/** Sets the value at the path of keys, making the missing objects and arrays on the way. */
const setAt = (target: unknown, fields: FieldKey[], value: unknown): void => {
  let current = target as Record<FieldKey, unknown>

  for (let index = 0; index <= fields.length - 2; index++) {
    const key = fields[index]!

    if (!current[key]) current[key] = typeof key === 'number' ? [] : {}

    current = current[key] as Record<FieldKey, unknown>
  }

  current[fields[fields.length - 1]!] = value
}

/** The reset counter of the nearest form above with its own copy of the model. */
const findParentReset = (link: UniformLink | undefined): Ref<number> | undefined => {
  for (let item = link; item; item = item.owner.node.parent as UniformLink | undefined) {
    if (item.owner.reset) return item.owner.reset
  }

  return undefined
}

type Options<QueryParams> = {
  initData: ((value: never) => unknown) | undefined
  useQueryFn: UseQueryDefault<unknown, QueryParams> | undefined
  queryParams: Ref<QueryParams | undefined> | undefined
  apiMethod: ((value: never) => Promise<RequestResponse<unknown>> | Promise<unknown> | unknown) | undefined
  asyncGetter: () => boolean
  fullPayloadGetter: () => boolean
  noInitGetter: () => boolean
  emitModelValue: (value: unknown, fields: FieldKey[]) => void
  emitInitModel: () => void
  emitSuccess: (value: unknown) => void
}

/**
 * The form that keeps the model, or that is saved on its own: the topmost one, one with `initData`, `useQueryFn` or
 * `apiMethod`. The fields inside report to it, and it holds the states of the whole form.
 */
export const useUniformRoot = <QueryParams>(link: UniformLink, options: Options<QueryParams>): UniformOwner => {
  const owner: UniformOwner = {
    node: link,
    entries: shallowReactive(new Set<UniformEntry>()),
  }

  link.owner = owner

  const query = options.useQueryFn
    ? options.useQueryFn(options.queryParams as Ref<QueryParams>, {enabled: computed(() => !link.props.modelValue)})
    : undefined

  if (query) owner.skeleton = computed(() => !query.data.value && query.isEnabled.value)

  const copy = (options.initData ?? copyItem) as (value: unknown) => unknown

  const submit = (): void => void owner.submit?.()

  let initFields: ((value: unknown, payload: Record<string, unknown>) => void) | undefined

  if (options.initData || query) {
    const source = query ? () => link.source() ?? query.data.value : () => link.source()

    const data = ref(copy(source() ?? {}))
    const init = ref(copy(source() ?? {}))
    const reset = ref(0)

    owner.value = () => data.value
    owner.init = () => init.value
    owner.reset = reset

    // A new value from the parent or the query — e.g. a save that updated the cache — keeps the changes not saved yet,
    // unless the query now loads another item or the parent form was reset.
    // While that item loads, the form keeps its model — e.g. the one a create just returned — and takes the loaded one whole.
    const parentReset = findParentReset(link.parent)
    let resetPending = false

    watch([source, () => options.queryParams?.value, () => parentReset?.value], ([value, params, parentResetValue], [, paramsOld, parentResetOld]) => {
      const isReset = resetPending || !isSame(params, paramsOld) || parentResetValue !== parentResetOld

      resetPending = isReset && value === undefined && (query?.isEnabled.value ?? false)

      if (resetPending) return

      const next = copy(value ?? {})

      data.value = isReset ? next : keepChanges(next, data.value, init.value)
      init.value = copy(value ?? {})

      if (isReset) reset.value++
    })

    owner.initModel = value => {
      if (query && value) query.setData(value)

      if (value) {
        data.value = copy(value)
        init.value = copy(value)
        reset.value++
      } else {
        init.value = copyItem(data.value)
      }
    }

    /**
     * Takes the saved `payload` as the initial value of its fields, leaving the rest of the model as it is: other fields
     * may hold changes that were not sent. With the saved `value`, its fields are taken from it, in the model too.
     */
    initFields = (value, payload) => {
      if (!(data.value instanceof Object) || !(init.value instanceof Object)) return owner.initModel?.(value)

      if (query && value) query.setData(value)

      const fieldSource = (value !== undefined ? copy(value) : payload) as Record<string, unknown>
      const model = data.value as Record<string, unknown>
      const initModel = init.value as Record<string, unknown>

      for (const key of Object.keys(payload)) {
        if (value !== undefined) model[key] = copyItem(fieldSource[key])

        initModel[key] = copyItem(fieldSource[key])
      }
    }

    owner.write = (fields, value) => {
      if (fields.length) setAt(data.value, fields, value)
      else data.value = value

      if (options.asyncGetter()) return nextTick(submit)
    }

    owner.initPath = (fields, value) => {
      if (!fields.length) return owner.initModel?.(value)

      setAt(data.value, fields, copyItem(value))
      setAt(init.value, fields, copyItem(value))
    }
  } else if (!link.parent) {
    owner.write = (fields, value) => {
      const field = link.field() as FieldKey | undefined

      options.emitModelValue(value, field !== undefined ? [field, ...fields] : fields)
    }

    owner.initModel = () => options.emitInitModel()
  }

  if (!options.apiMethod) return owner

  const submitApi = useUniformSubmit<unknown, unknown>(
    () => {
      const value = link.value()

      if (link.leaf || !(value instanceof Object) || options.fullPayloadGetter()) return value

      const payload = getChangedPayload<Record<PropertyKey, unknown>>(value, link.init() as object, keysUnder(link, (_, child) => child.fullPayload()))

      // Saving each change on its own: an invalid field waits until it is fixed.
      if (options.asyncGetter()) {
        for (const key of keysUnder(link, entry => !entry.isValid())) delete payload[key as PropertyKey]
      }

      return payload
    },
    options.apiMethod as (value: unknown) => Promise<unknown>,
    (silent, includeMessage, onlyChanged) => link.api.validate(silent, includeMessage, onlyChanged),
    payload => link.api.invalidate(payload),
    options.emitSuccess,
    (result, payload, partial) => {
      if (partial && initFields) initFields(result, payload as Record<string, unknown>)
      else link.initModel(result ?? payload)
    },
    (onlyChanged, fields) => link.api.prepareMessage(onlyChanged, fields),
    options.noInitGetter,
    options.asyncGetter,
    options.fullPayloadGetter,
  )

  owner.submit = submitApi.submit
  owner.submitting = submitApi.submitting

  provide(wUniformStepperController, {
    submit: submitApi.submit,
    submitting: () => submitApi.submitting.value,
    hasChanges: () => link.reportsChanges(),
    fullPayload: options.fullPayloadGetter,
  })

  // In an overlay, the form keeps it open while it saves, and has it ask before closing with unsaved changes — saved as they change with `async`, they never wait.
  useLayerBusy(() => submitApi.submitting.value)
  useLayerChanges(() => !options.asyncGetter() && link.reportsChanges())

  return owner
}
