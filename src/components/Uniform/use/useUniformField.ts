import type {InvalidatePayload, UniformValidate} from '../types'
import type {UniformLeaf, UniformLink} from '../utils/link'

import {type ComputedRef, computed, nextTick, ref, shallowRef} from 'vue'

import {useFieldMessage} from '@/components/FieldWrapper/use/useFieldSaved'
import {validateRequired} from '@/utils/validate'

import {isSame, scrollToValidator} from '../utils/utils'

type ValidateMethod = (value: unknown) => string | undefined

type FieldProps = {
  required?: boolean
  mandatory?: boolean
  validate?: ValidateMethod | ValidateMethod[]
}

const isEmpty = (value: unknown): boolean => Array.isArray(value)
  ? value.length === 0
  : value === undefined || value === null || value === ''

/** The state of a field: the only level of a form that compares and validates its value. */
export const useUniformField = (link: UniformLink, props: FieldProps) => {
  const showMessage = useFieldMessage()

  const hasShownError = ref(false)
  const errors = shallowRef<string[]>([])

  let fieldRef: ComponentInstance<unknown> | ComponentInstance<unknown>[] | undefined
  let changes: ComputedRef<boolean> | undefined

  const setFieldRef = (value: unknown): void => {
    fieldRef = value as typeof fieldRef
  }

  const errorMessage = (): string | undefined => hasShownError.value && errors.value.length ? errors.value.join(', ') : undefined

  const hasValue = (): boolean | null => {
    if (!props.required && !props.mandatory) return null

    const value = link.value()
    const exact = !isEmpty(value) && value !== false

    return props.mandatory && !exact ? null : exact
  }

  const hasChanges = (): boolean => (changes ??= computed(() => {
    const init = link.init()
    const value = link.value()

    if (init === undefined || init === null || (Array.isArray(init) && init.length === 0)) return !isEmpty(value)

    return !isSame(value, init)
  })).value

  const isValid = (): boolean => errors.value.length === 0

  const scrollTo = (): void => {
    const element = Array.isArray(fieldRef) ? fieldRef[0]?.$el : fieldRef?.$el

    if (element instanceof HTMLElement) scrollToValidator(element)
  }

  const validateValue = (value: unknown): string[] => {
    const requiredMessage = props.required ? validateRequired(value) : undefined

    if (requiredMessage) return [requiredMessage]

    const message: string[] = []

    if (props.validate === undefined) return message

    for (const fn of Array.isArray(props.validate) ? props.validate : [props.validate]) {
      const result = fn(value)

      if (result) message.push(result)
    }

    return message
  }

  const validateOnUpdate = (value: unknown): void => {
    const message = validateValue(value)

    errors.value = message

    if (message.length === 0) nextTick(() => hasShownError.value = false)
  }

  const validate: UniformValidate = (silent, includeMessage, onlyChanged) => {
    if (onlyChanged && (link.props.noChanges || !hasChanges())) return undefined

    const message = validateValue(link.value())

    errors.value = message

    if (!silent) {
      hasShownError.value = message.length > 0

      if (hasShownError.value) scrollTo()
    }

    if (!includeMessage || !message.length) return undefined

    return {
      title: link.title() ?? link.field()?.toString(),
      message,
    }
  }

  const invalidate = (messages: InvalidatePayload): void => {
    const field = link.field()

    if (field !== undefined && messages instanceof Object && (field as PropertyKey) in messages) {
      messages = messages[field as keyof typeof messages] as InvalidatePayload
    }

    if (typeof messages === 'string') errors.value = [...errors.value, messages]
    else if (Array.isArray(messages)) errors.value = [...errors.value, ...messages]

    hasShownError.value = errors.value.length !== 0
  }

  const getInvalidatePayload = (): InvalidatePayload | undefined => errors.value.length ? [...errors.value] : undefined

  const prepareMessage = (onlyChanged?: boolean) => !onlyChanged || (!link.props.noChanges && hasChanges())
    ? (message: string) => showMessage(message)
    : () => void 0

  const cancel = (): void => {
    for (const instance of Array.isArray(fieldRef) ? fieldRef : [fieldRef]) {
      if (instance && 'cancel' in instance && typeof instance.cancel === 'function') instance.cancel()
    }
  }

  const leaf: UniformLeaf = {
    hasChanges,
    hasValue,
    hasShownError: () => hasShownError.value,
    isValid,
    validate,
    invalidate,
    getInvalidatePayload,
    prepareMessage,
    getFieldChanged: field => link.field() === field && !link.props.noChanges && hasChanges(),
    validateOnUpdate,
    cancel,
  }

  return {
    leaf,
    setFieldRef,
    errorMessage,
  }
}
