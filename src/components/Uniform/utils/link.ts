import type {InvalidatePayload, ValidateResponse} from '../types'

import {type ComputedRef, type EffectScope, computed, getCurrentInstance, inject, markRaw} from 'vue'

import {Modal} from '@/utils/Modal'

import {
  type FieldKey,
  type UniformEntry,
  type UniformNode,
  type UniformOwner,
  getFieldChangedAt,
  getInvalidatePayloadAt,
  hasChangesAt,
  hasShownErrorAt,
  hasValueAt,
  invalidateAt,
  isValidAt,
  prepareMessageAt,
  validateAt,
} from './entries'
import {wUniformUpdater} from './injection'
import {type UniformList, createUniformList} from './list'
import {isChanged} from './utils'

export type UniformLinkProps = {
  modelValue?: unknown
  modelValueInit?: unknown
  field?: unknown
  title?: string
  required?: boolean
  fullPayload?: boolean
  noChanges?: boolean
  readonly?: boolean
  disabled?: boolean
  skeleton?: boolean
  submitting?: boolean
  async?: boolean
  initHasValue?: boolean | null
  initHasError?: boolean
  confimGetter?: (payload: never, data: never) => ConfirmProps | Promise<ConfirmProps | undefined> | undefined
}

/** The states and checks of a field, or of a form for all the fields inside it. */
export type UniformApi = {
  hasChanges: () => boolean
  hasValue: () => boolean | null
  hasShownError: () => boolean
  isValid: () => boolean
  validate: (silent?: boolean, includeMessage?: boolean, onlyChanged?: boolean) => ValidateResponse
  invalidate: (payload: InvalidatePayload) => void
  getInvalidatePayload: () => InvalidatePayload | undefined
  prepareMessage: (onlyChanged?: boolean, fields?: string[]) => (message: string) => void
  getFieldChanged: (field: string) => boolean
}

export type UniformLeaf = UniformApi & {
  validateOnUpdate: (value: unknown) => void
  /** Drops the unsaved draft of the control. */
  cancel: () => void
}

const isIndex = (field: unknown): boolean => typeof field === 'number'
  ? Number.isInteger(field)
  : typeof field === 'string' && /^\d+$/.test(field)

const getKey = (value: unknown, field: unknown): unknown => (value as Record<PropertyKey, unknown> | null | undefined)?.[field as PropertyKey]

/**
 * One level of a form: the WUniform, the field it edits in the level above, and the way up to the form that keeps the
 * model. A level that only leads to the fields inside it does no work of its own: the fields read their value and
 * initial value through it, and write by the path of keys it adds to.
 *
 * Passed to the levels inside with the scope, so it reaches them also when the scope is passed outside the component
 * tree, such as into a modal.
 */
export class UniformLink implements UniformNode, UniformApi {
  owner!: UniformOwner
  leaf: UniformLeaf | undefined = undefined
  list: UniformList | undefined = undefined

  private changesState: ComputedRef<boolean> | undefined = undefined
  private valueState: ComputedRef<boolean | null> | undefined = undefined
  private errorState: ComputedRef<boolean> | undefined = undefined
  private validState: ComputedRef<boolean> | undefined = undefined
  private aboveState: ComputedRef<boolean> | undefined = undefined
  private closeModal: (() => void) | null = null
  private bound: Record<string, unknown> | undefined = undefined

  constructor(
    readonly parent: UniformLink | undefined,
    readonly props: UniformLinkProps,
    readonly hide: number,
    private readonly scope: EffectScope | undefined,
  ) {
    if (parent) this.owner = parent.owner

    markRaw(this)
  }

  field(): unknown {
    return this.props.field
  }

  title(): string | undefined {
    return this.props.title
  }

  fullPayload(): boolean {
    return this.props.fullPayload ?? false
  }

  get isOwner(): boolean {
    return this.owner.node === this
  }

  /** The field's checks for a field, the ones for all the fields inside for a form. */
  get api(): UniformApi {
    return this.leaf ?? this
  }

  /** The value at `field` in the model the level got. */
  source(): unknown {
    const field = this.props.field

    return field === undefined ? this.props.modelValue : getKey(this.props.modelValue, field)
  }

  value(): unknown {
    return this.isOwner && this.owner.value ? this.owner.value() : this.source()
  }

  init(): unknown {
    if (this.isOwner && this.owner.init) return this.owner.init()

    const field = this.props.field

    if (this.parent) return field === undefined ? this.parent.init() : this.parent.initOf(field)

    return field === undefined ? this.props.modelValueInit : getKey(this.props.modelValueInit, field)
  }

  /** The initial value at `field` of this level: of the item itself for an item of an array, wherever it moved. */
  initOf(field: unknown): unknown {
    if (isIndex(field) && Array.isArray(this.value())) {
      const list = this.ensureList()

      if (list) return list.initOf(Number(field))
    }

    return getKey(this.init(), field)
  }

  /** Makes the state of an array value once the level holds one. */
  ensureList(): UniformList | undefined {
    if (!this.list && this.scope) {
      const tab = getCurrentInstance() ? inject(wUniformUpdater, undefined) : undefined

      this.list = this.scope.run(() => createUniformList(this, tab))
    }

    return this.list
  }

  /** Writes the value at the path of keys inside this level, in the form that keeps the model. */
  write(fields: FieldKey[], value: unknown): Promise<void> | void {
    if (this.isOwner && this.owner.write) return this.owner.write(fields, value)

    const field = this.props.field as FieldKey | undefined

    return this.parent?.write(field === undefined ? fields : [field, ...fields], value)
  }

  initModel(value?: unknown): void {
    if (this.isOwner && this.owner.initModel) return this.owner.initModel(value)

    this.parent?.initModel()
  }

  /** Sets the value at the path of keys inside this level and takes it as saved: the other changes of the form stay. */
  initModelInner(value: unknown, fields: FieldKey[]): void {
    this.initAt(fields, value, true)
  }

  /** Takes the value at the path of keys inside this level as saved, in the form that keeps the model; with `setModel`, sets it in the model too. */
  initAt(fields: FieldKey[], value: unknown, setModel: boolean): void {
    if (this.isOwner && this.owner.initPath) return this.owner.initPath(fields, value, setModel)

    const field = this.props.field as FieldKey | undefined

    this.parent?.initAt(field === undefined ? fields : [field, ...fields], value, setModel)
  }

  private applyValue(value: unknown): Promise<void> | void {
    this.leaf?.validateOnUpdate(value)

    return this.write([], value)
  }

  /** Sets the value of the level, after the confirm of `confimGetter` when it returns one. */
  async updateModelValue(value: unknown): Promise<void> {
    this.closeModal?.()

    let confirmProps = this.props.confimGetter?.(value as never, this.props.modelValue as never)

    if (confirmProps instanceof Promise) confirmProps = await confirmProps

    if (!confirmProps) return this.applyValue(value)

    return new Promise(resolve => {
      this.closeModal = Modal.addConfirm({
        ...confirmProps,
        onCancel: () => {
          this.leaf?.cancel()
          resolve()
        },
        onAccept: () => resolve(this.applyValue(value)),
      }, () => this.closeModal = null)
    })
  }

  select(item: unknown): Promise<void> {
    return this.updateModelValue([...(this.value() as unknown[] | undefined) ?? [], item])
  }

  unselect(item: unknown): Promise<void> {
    const list = (this.value() as unknown[] | undefined)?.slice() ?? []
    const index = list.indexOf(item)

    if (index !== -1) list.splice(index, 1)

    return this.updateModelValue(list)
  }

  updateModelValueInner(value: unknown, fields: FieldKey[]): void {
    void this.write(fields, value)
  }

  /** The method bound to the level, made once, for the scope and the template ref. */
  bind<Fn>(key: string, make: () => Fn): Fn {
    const bound = this.bound ??= {}

    return (bound[key] ??= make()) as Fn
  }

  hasChanges(): boolean {
    return (this.changesState ??= computed(() => hasChangesAt(this))).value
  }

  hasValue(): boolean | null {
    return (this.valueState ??= computed(() => hasValueAt(this))).value
  }

  hasShownError(): boolean {
    return (this.errorState ??= computed(() => hasShownErrorAt(this))).value
  }

  isValid(): boolean {
    return (this.validState ??= computed(() => isValidAt(this))).value
  }

  validate(silent?: boolean, includeMessage?: boolean, onlyChanged?: boolean): ValidateResponse {
    return validateAt(this, silent, includeMessage, onlyChanged)
  }

  invalidate(payload: InvalidatePayload): void {
    invalidateAt(this, payload)
  }

  getInvalidatePayload(): InvalidatePayload | undefined {
    return getInvalidatePayloadAt(this)
  }

  prepareMessage(onlyChanged?: boolean, fields?: string[]): (message: string) => void {
    return prepareMessageAt(this, onlyChanged, fields)
  }

  getFieldChanged(field: string): boolean {
    return getFieldChangedAt(this, field)
  }

  /** The states the level reports to the forms above, the tabs and the template ref: its own, or the ones it is given. */
  reportsChanges(): boolean {
    return !this.props.noChanges && this.api.hasChanges()
  }

  reportsValue(): boolean | null {
    return this.props.initHasValue !== undefined ? this.props.initHasValue : this.api.hasValue()
  }

  reportsError(): boolean {
    return this.props.initHasError !== undefined ? this.props.initHasError : this.api.hasShownError()
  }

  /**
   * Whether the value at this level in the model of the form above differs from its initial one there. A form with its
   * own model writes into the form above only when it saves into it, after which its own fields have no changes.
   */
  changedAbove(): boolean {
    const parent = this.parent

    if (!parent) return false

    return (this.aboveState ??= computed(() => {
      // With no initial value above, as in a form whose parent gives no `modelValueInit`, nothing counts as changed there.
      if (!parent.owner.init && parent.init() === undefined) return false

      const field = this.props.field

      return field === undefined
        ? isChanged(parent.value(), parent.init())
        : isChanged(getKey(parent.value(), field), parent.initOf(field))
    })).value
  }

  /** The entry a field, or a form with its own model inside another form, reports with. */
  entry(): UniformEntry {
    const isOwnerInside = this.isOwner && !!this.parent

    return {
      node: this,
      terminal: true,
      hasChanges: isOwnerInside
        ? () => this.reportsChanges() || (!this.props.noChanges && this.changedAbove())
        : () => this.reportsChanges(),
      hasValue: () => this.reportsValue(),
      hasShownError: () => this.reportsError(),
      isValid: () => this.api.isValid(),
      validate: (silent, includeMessage, onlyChanged) => this.api.validate(silent, includeMessage, onlyChanged),
      invalidate: payload => this.api.invalidate(payload),
      getInvalidatePayload: () => this.api.getInvalidatePayload(),
      prepareMessage: onlyChanged => this.api.prepareMessage(onlyChanged),
    }
  }
}
