import type {ValidateResponse} from '../types'
import type {UniformEntry} from './entries'

import {type InjectionKey, computed, provide, shallowReactive} from 'vue'

/** Adds a field to the tab it is in, and returns the function that removes it. */
export const wUniformUpdater = Symbol('wUniformUpdater') as InjectionKey<(entry: UniformEntry) => () => void>

export type WUniformStepperController = {
  submitting: () => boolean
  hasChanges: () => boolean
  fullPayload: () => boolean
  submit: () => Promise<boolean>
}

export const wUniformStepperController = Symbol('wUniformStepperController') as InjectionKey<WUniformStepperController>

/** The states of the fields inside a tab. */
export const useUniformState = () => {
  const entries = shallowReactive(new Set<UniformEntry>())

  provide(wUniformUpdater, entry => {
    entries.add(entry)

    return () => entries.delete(entry)
  })

  const hasChanges = computed(() => [...entries].some(item => item.hasChanges()))
  const hasValue = computed(() => [...entries].some(item => item.hasValue()))
  const hasError = computed(() => [...entries].some(item => item.hasShownError()))

  /** Checks every field inside, showing their errors, and returns the messages. */
  const validate = (): ValidateResponse => {
    const message = [...entries]
      .filter(item => item.terminal)
      .map(item => item.validate(false, true))
      .filter(item => item !== undefined)

    return message.length ? {title: undefined, message} : undefined
  }

  return {
    hasChanges,
    hasValue,
    hasError,
    validate,
  }
}
