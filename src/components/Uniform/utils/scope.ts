import type {FieldKey} from './entries'
import type {UniformLink} from './link'

import {markRaw} from 'vue'

import {noop} from './entries'

const ownSkeleton = (link: UniformLink): boolean | undefined => {
  const skeleton = link.isOwner ? link.owner.skeleton : undefined

  return skeleton ? skeleton.value : link.props.skeleton
}

const ownSubmitting = (link: UniformLink): boolean | undefined => {
  const submitting = link.isOwner ? link.owner.submitting : undefined

  return submitting ? submitting.value : link.props.submitting
}

/**
 * The methods and the states of the scope of the default slot that only the template reads: the prototype of the
 * scope, made once for each WUniform. `v-bind="scope"` and spreading take only the own keys of the scope, so a nested
 * WUniform gets the same values on a re-render of the form and does not re-render.
 */
export class FormScope {
  declare readonly $: UniformLink

  constructor(link: UniformLink) {
    Object.defineProperty(this, '$', {value: link})
    markRaw(this)
  }

  /** The scope for a render: the values a nested WUniform takes, over the methods of the form. */
  create(): FormScope {
    const link = this.$
    const value = link.value()

    if (Array.isArray(value)) link.ensureList()

    return Object.assign(Object.create(this) as FormScope, {
      modelValue: value,
      readonly: link.props.readonly,
      disabled: link.props.disabled,
      skeleton: ownSkeleton(link),
      submitting: ownSubmitting(link),
      async: link.props.async,
      uniformLink: link,
    })
  }

  /** Kept for the templates that pass it on by hand: the nested forms reach theirs with `uniformLink`. */
  get ref(): (item: unknown) => void {
    return noop
  }

  get onUnmounted(): undefined {
    return undefined
  }

  get modelValueList(): Record<string, unknown> {
    return this.$.ensureList()?.modelValueList.value ?? {}
  }

  get modelValueInit(): unknown {
    return this.$.init()
  }

  get hasChanges(): boolean | undefined {
    return this.$.props.noChanges ? undefined : this.$.api.hasChanges()
  }

  get hasValue(): boolean | null {
    return this.$.api.hasValue()
  }

  get submit(): (() => Promise<boolean>) | undefined {
    return this.$.isOwner ? this.$.owner.submit : undefined
  }

  get select(): (item: unknown) => Promise<void> {
    const link = this.$

    return link.bind('select', () => (item: unknown) => link.select(item))
  }

  get unselect(): (item: unknown) => Promise<void> {
    const link = this.$

    return link.bind('unselect', () => (item: unknown) => link.unselect(item))
  }

  get initModel(): (value?: unknown) => void {
    const link = this.$

    return link.bind('initModelScope', () => (value?: unknown) => link.initModel(value ?? link.source()))
  }

  get onInitModel(): () => void {
    const link = this.$

    return link.bind('onInitModel', () => () => link.initModel())
  }

  get doValidate(): () => void {
    const link = this.$

    return link.bind('doValidate', () => () => link.api.validate())
  }

  get getInvalidatePayload(): () => unknown {
    const link = this.$

    return link.bind('getInvalidatePayload', () => () => link.api.getInvalidatePayload())
  }

  get updateModelValue(): (value: unknown) => Promise<void> {
    const link = this.$

    return link.bind('updateModelValue', () => (value: unknown) => link.updateModelValue(value))
  }

  get updateModelValueInner(): (value: unknown, fields: FieldKey[]) => void {
    const link = this.$

    return link.bind('updateModelValueInner', () => (value: unknown, fields: FieldKey[]) => link.updateModelValueInner(value, fields))
  }

  get initModelInner(): (value: unknown, fields: FieldKey[]) => void {
    const link = this.$

    return link.bind('initModelInner', () => (value: unknown, fields: FieldKey[]) => link.initModelInner(value, fields))
  }

  get 'onUpdate:modelValue'(): (value: unknown, fields: FieldKey[]) => void {
    return this.updateModelValueInner
  }
}

/** The form above is saving, or the field itself is. */
const isSubmitting = (link: UniformLink): boolean => !!link.props.submitting || (link.isOwner && !!link.owner.submitting?.value)

/** Makes the scope of the `field` slot for a render, spread whole onto the control. Its functions are made once. */
export const createFieldScope = (link: UniformLink, setFieldRef: (value: unknown) => void, errorMessage: () => string | undefined) => {
  const leaf = link.leaf!
  const updateModelValue = (value: unknown) => link.updateModelValue(value)
  const onInitModel = () => link.initModel()
  const onSelect = (item: unknown) => link.select(item)
  const onUnselect = (item: unknown) => link.unselect(item)

  return () => {
    const hasChanges = link.props.noChanges ? undefined : leaf.hasChanges()
    const submitting = isSubmitting(link)

    return {
      ref: setFieldRef,
      title: link.props.title,
      modelValue: link.value(),
      errorMessage: errorMessage(),
      hasChanges,
      hasValue: leaf.hasValue(),
      loading: !!link.props.async && !!hasChanges && submitting,
      disabled: !!link.props.disabled || (!link.props.async && submitting),
      readonly: link.props.readonly,
      skeleton: ownSkeleton(link),
      required: link.props.required,
      async: link.props.async,
      onInitModel,
      onSelect,
      onUnselect,
      updateModelValue,
      'onUpdate:modelValue': updateModelValue,
    }
  }
}

/** What a template ref of WUniform gets, read when it is used. */
export class UniformExpose {
  declare readonly $: UniformLink
  declare readonly id: string

  constructor(link: UniformLink, id: string) {
    Object.defineProperty(this, '$', {value: link})
    Object.defineProperty(this, 'id', {value: id, enumerable: true})
    markRaw(this)
  }

  get field() {
    return this.$.props.field
  }

  get hasChanges() {
    return this.$.reportsChanges()
  }

  get hasValue() {
    return this.$.reportsValue()
  }

  get isValid() {
    return this.$.api.isValid()
  }

  get hasShownError() {
    return this.$.reportsError()
  }

  get fullPayload() {
    return this.$.fullPayload()
  }

  get modelValue() {
    return this.$.value()
  }

  get skeleton() {
    return ownSkeleton(this.$)
  }

  get submitting() {
    return ownSubmitting(this.$)
  }

  get submit() {
    return this.$.isOwner ? this.$.owner.submit : undefined
  }

  get validate() {
    const link = this.$

    return link.bind('validate', () => (silent?: boolean, includeMessage?: boolean, onlyChanged?: boolean) => link.api.validate(silent, includeMessage, onlyChanged))
  }

  get invalidate() {
    const link = this.$

    return link.bind('invalidate', () => (payload: Parameters<typeof link.invalidate>[0]) => link.api.invalidate(payload))
  }

  get getInvalidatePayload() {
    const link = this.$

    return link.bind('getInvalidatePayload', () => () => link.api.getInvalidatePayload())
  }

  get prepareMessage() {
    const link = this.$

    return link.bind('prepareMessage', () => (onlyChanged?: boolean, fields?: string[]) => link.api.prepareMessage(onlyChanged, fields))
  }

  get showMessage() {
    const link = this.$

    return link.bind('showMessage', () => (message: string, onlyChanged?: boolean, fields?: string[]) => link.api.prepareMessage(onlyChanged, fields)(message))
  }

  get getFieldChanged() {
    const link = this.$

    return link.bind('getFieldChanged', () => (field: string) => link.api.getFieldChanged(field))
  }

  get updateModelValue() {
    const link = this.$

    return link.bind('updateModelValue', () => (value: unknown) => link.updateModelValue(value))
  }

  get updateModelValueInner() {
    const link = this.$

    return link.bind('updateModelValueInner', () => (value: unknown, fields: FieldKey[]) => link.updateModelValueInner(value, fields))
  }

  get initModel() {
    const link = this.$

    return link.bind('initModel', () => (value?: unknown) => link.initModel(value))
  }

  get initModelInner() {
    const link = this.$

    return link.bind('initModelInner', () => (value: unknown, fields: FieldKey[]) => link.initModelInner(value, fields))
  }
}
