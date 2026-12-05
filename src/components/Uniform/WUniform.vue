<template>
  <component :is="props.tag ?? WEmptyComponent">
    <slot
      v-if="fieldScope && props.field !== undefined"
      name="field"
      v-bind="fieldScope()"
    />

    <slot
      v-if="formScope"
      v-bind="(formScope.create() as unknown as UniformScope<ResultModel, InnerModel>)"
    />
  </component>
</template>

<script setup lang="ts" generic="
  Model,
  QueryParams,
  Field extends keyof NonNullable<Model> | undefined = undefined,
  InnerModel = Model extends unknown[]
    ? Field extends number ? Model[number] : Model
    : Field extends keyof Model ? Model[Field]
    : Model,
  ResultModel = InnerModel
"
>
import type {InnerInstanceExpose, UniformScope, UniformScopeField} from './types'

import {type Ref, type VNode, getCurrentInstance, getCurrentScope, inject, onScopeDispose, onUnmounted, toRef, useId} from 'vue'

import {useUniformField} from './use/useUniformField'
import {useUniformRoot} from './use/useUniformRoot'
import {HIDE_CHANGES, HIDE_ERROR, HIDE_VALUE, addEntry, stateEntry} from './utils/entries'
import {wUniformUpdater} from './utils/injection'
import {UniformLink, type UniformLinkProps} from './utils/link'
import {FormScope, UniformExpose, createFieldScope} from './utils/scope'

import WEmptyComponent from '../EmptyComponent/WEmptyComponent.vue'

type PropsBase = {
  /** The level above, passed with the scope: a nested WUniform reads and writes the model through it. */
  uniformLink?: UniformLink
  /** Key the form registers under with its parent form and with tabs. Generated when unset. */
  id?: string
  /** The model to edit. A field gets its parent's model with the scope and reads the value at `field`. */
  modelValue?: Model
  /** Initial model that `hasChanges` compares against, when the form has no copy of its own. */
  modelValueInit?: Model
  /** Key in the parent's model that this form or field edits. */
  field?: Field
  /** Builds the editable model from the given or loaded value, or from `undefined` while there is none, as in a create form. With it, the form keeps its own copy of the model instead of emitting `update:model-value`. */
  initData?: (value: InnerModel | undefined) => ResultModel
  /** Saves the model on submit. Gets only the changed fields unless `fullPayload`. The result becomes the new initial model and is emitted with `success`; the field errors of a rejected `ApiError` are shown on the fields. */
  apiMethod?: (value: Partial<ResultModel>) => Promise<RequestResponse<InnerModel>> | Promise<InnerModel> | InnerModel | undefined | void
  /** Passed to the slots, and with the scope to every field of the form. */
  readonly?: boolean
  /** Passed to the slots, and with the scope to every field of the form. */
  disabled?: boolean

  /** Element to wrap the content in. Renders no wrapper when unset. */
  tag?: string
  /** Title of the field, passed to the `field` slot. Also names the field in validation messages. */
  title?: string
  /** The field must have a value. Checked before `validate` and passed to the `field` slot. */
  required?: boolean
  /** Counts the field in the form's `hasValue`, which tabs show with `showHasValue`, without making it required. */
  mandatory?: boolean
  /** Passed to the slots, and with the scope to every field of the form. Set on its own while `useQueryFn` loads. */
  skeleton?: boolean
  /** Saves every change right away. The changed field shows a spinner instead of the whole form being disabled. Only changed fields are checked and sent: an invalid one shows its error and waits until it is fixed, while the rest are saved. A change made while saving is sent once the save ends. */
  async?: boolean
  /** Functions returning an error message for an invalid value. Errors show after a submit attempt, or on each change with `async`, and clear as soon as the value is valid. */
  validate?: ValidateFn | ValidateFn[]
  /** Submitting state of a parent form, received with the scope. */
  submitting?: boolean
  /** Keeps the current model after a successful submit instead of taking the result as the new initial model. */
  noInit?: boolean
  /** Submits the whole model instead of only the changed fields. On a field, sends its whole object when anything in it changed. */
  fullPayload?: boolean
  /** Overrides the `hasValue` state reported to the parent, e.g. while the fields are not mounted. */
  initHasValue?: boolean | null
  /** Overrides the error state reported to the parent, e.g. while the fields are not mounted. */
  initHasError?: boolean
  /** Never reports unsaved changes. */
  noChanges?: boolean
  /** Returns the props of a confirm modal to show before a change is applied. The change is dropped on cancel, along with the field's unsaved draft; returning nothing applies it at once. */
  confimGetter?: (payload: ResultModel, data: Model) => ConfirmProps | Promise<ConfirmProps | undefined> | undefined
}

type PropsNoQuery = {
  useQueryFn?: never
  queryParams?: never
  noParams?: never
}

type PropsQueryWithParams = {
  /** Query that loads the model when `modelValue` is not given. The form shows skeletons until it loads. */
  // eslint-disable-next-line vue/no-required-prop-with-default
  useQueryFn: UseQueryDefault<InnerModel, QueryParams>
  /** Params of `useQueryFn`. */
  // eslint-disable-next-line vue/no-required-prop-with-default
  queryParams: QueryParams
  noParams?: never
}

type PropsQueryWithNoParams = {
  // eslint-disable-next-line vue/no-required-prop-with-default
  useQueryFn: UseQueryDefault<InnerModel, undefined>
  queryParams?: never
  /** `useQueryFn` takes no params. */
  // eslint-disable-next-line vue/no-required-prop-with-default
  noParams: true
}

const props = withDefaults(defineProps<PropsBase & (PropsNoQuery | PropsQueryWithParams | PropsQueryWithNoParams)>(), {
  uniformLink: undefined,
  id: undefined,
  modelValue: undefined,
  modelValueInit: undefined,
  field: undefined,
  initData: undefined,
  apiMethod: undefined,
  useQueryFn: undefined,
  queryParams: undefined,
  noParams: undefined,

  tag: undefined,
  title: undefined,
  validate: undefined,
  initHasValue: undefined,
  initHasError: undefined,
  confimGetter: undefined,
})

const emit = defineEmits<{
  /** A changed value and the path of keys to it, from a form without its own copy of the model. */
  (e: 'update:model-value', value: ResultModel, fields: (string | number)[]): void
  /** `apiMethod` resolved, with its result or, when it returned nothing, the submitted payload. */
  (e: 'success', value: InnerModel): void
  /** The form was unmounted, with its `id`. */
  (e: 'unmounted', id: string): void
  /** Asks the parent to take the current model as the initial one, from a form without its own copy of the model. */
  (e: 'init-model'): void
  /** Asks the parent to take the value at the path of keys as initial, from a form without its own copy of the model, e.g. on `initModelInner`. Without a listener, `init-model` is emitted instead. */
  (e: 'init-model-inner', value: unknown, fields: (string | number)[]): void
}>()

const id = props.id ?? useId()

const slots = defineSlots<{
  /** Renders the control of a field. Spread the scope onto it with `v-bind`: it carries the model, title, error message and states. */
  field?: (props: UniformScopeField<ResultModel>) => VNode[]
  /** Renders the fields of a form. Spread the scope onto each nested WUniform with `v-bind`; it also has `submit`, `submitting` and `hasChanges`. */
  default?: (props: UniformScope<ResultModel, InnerModel>) => VNode[]
}>()

const parentLink = props.uniformLink

const instance = getCurrentInstance()

// Keeps the model, or is saved on its own. Any other nested WUniform only adds its field to the path the fields inside it take.
const isOwner = !parentLink || !!props.initData || !!props.useQueryFn || !!props.apiMethod

const link = new UniformLink(
  parentLink,
  props as UniformLinkProps,
  (props.noChanges ? HIDE_CHANGES : 0) | (props.initHasValue !== undefined ? HIDE_VALUE : 0) | (props.initHasError !== undefined ? HIDE_ERROR : 0),
  getCurrentScope(),
)

if (isOwner) {
  useUniformRoot(link, {
    initData: props.initData as ((value: never) => unknown) | undefined,
    useQueryFn: props.useQueryFn as UseQueryDefault<unknown, QueryParams> | undefined,
    queryParams: props.useQueryFn && !props.noParams ? toRef(() => props.queryParams) as Ref<QueryParams | undefined> : undefined,
    apiMethod: props.apiMethod as ((value: never) => unknown) | undefined,
    asyncGetter: () => props.async,
    fullPayloadGetter: () => props.fullPayload,
    noInitGetter: () => props.noInit,
    emitModelValue: (value, fields) => emit('update:model-value', value as ResultModel, fields),
    emitInitModel: () => emit('init-model'),
    emitInitModelInner: (value, fields) => {
      if (instance?.vnode.props?.onInitModelInner) emit('init-model-inner', value, fields)
      else emit('init-model')
    },
    emitSuccess: value => emit('success', value as InnerModel),
  })
}

const leafState = slots.field ? useUniformField(link, props as Parameters<typeof useUniformField>[1]) : undefined

if (leafState) link.leaf = leafState.leaf

const tab = inject(wUniformUpdater, undefined)

if (isOwner && parentLink) {
  // A form with its own model reports to the form above as one field.
  addEntry(parentLink.owner, link.entry(), undefined)

  // Its fields report to the tab themselves; what it saved into the form above, only it knows.
  const removeFromTab = tab?.(stateEntry(link, {hasChanges: () => !props.noChanges && link.changedAbove()}))

  if (removeFromTab) onScopeDispose(removeFromTab)
}

if (leafState) {
  addEntry(link.owner, link.entry(), tab)
} else if (props.initHasValue !== undefined || props.initHasError !== undefined) {
  // Reports the states it is given in place of the ones of its fields, e.g. while they are not mounted.
  addEntry(link.owner, stateEntry(link, {
    hasValue: () => props.initHasValue ?? null,
    hasShownError: () => props.initHasError ?? false,
  }), tab)
}

// The functions of the scopes are made once: a re-render passes the nested forms and the control the same values, so they re-render only when one changes.
const formScope = slots.default ? new FormScope(link) : undefined
const fieldScope = leafState ? createFieldScope(link, leafState.setFieldRef, leafState.errorMessage) as unknown as () => UniformScopeField<ResultModel> : undefined

defineExpose(new UniformExpose(link, id) as unknown as InnerInstanceExpose<InnerModel, ResultModel>)

if (instance?.vnode.props?.onUnmounted) onUnmounted(() => emit('unmounted', id))
</script>
