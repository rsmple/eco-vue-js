<template>
  <component :is="props.tag ?? WEmptyComponent">
    <slot
      v-if="field !== undefined && $slots.field && scopeField"
      name="field"
      v-bind="{
        ref: scopeField.setFieldRef,
        title,
        modelValue: scopeModel.modelValue.value,
        errorMessage: scopeField.errorMessageString.value,
        hasChanges: scopeField.hasChanges?.value,
        hasValue: scopeField.hasValue.value,
        loading: async && scopeField.hasChanges?.value && (submitting || (scopeSubmit?.submitting.value ?? false)),
        disabled: disabled || (!async && (submitting || (scopeSubmit?.submitting.value ?? false))),
        readonly,
        skeleton: scopeModel.skeleton ? scopeModel.skeleton.value : skeleton,
        required,
        async,
        onInitModel: () => scopeModel.initModel(),
        onSelect: scopeModel.select,
        onUnselect: scopeModel.unselect,
        updateModelValue: scopeModel.updateModelValue,
        'onUpdate:modelValue': scopeModel.updateModelValue,
      }"
    />

    <slot
      v-bind="{
        ref: scopeForm?.addRef,
        modelValue: scopeModel.modelValue.value,
        modelValueList: scopeModel.modelValueList.value,
        modelValueInit: scopeModel.modelValueInit.value,
        async,
        skeleton: scopeModel.skeleton ? scopeModel.skeleton.value : skeleton,
        hasChanges: noChanges ? undefined : scope?.hasChanges?.value ,
        hasValue: scope?.hasValue.value ?? false,
        submitting: scopeSubmit ? scopeSubmit.submitting.value : submitting,
        disabled,
        readonly,
        submit: scopeSubmit?.submit,
        onUnmounted: scopeForm?.removeRef,
        select: scopeModel.select,
        unselect: scopeModel.unselect,
        initModel: (value?: InnerModel) => scopeModel.initModel(value ?? scopeModel.innerModel.value),
        doValidate: scope?.validate ?? (() => undefined),
        getInvalidatePayload: scope?.getInvalidatePayload ?? (() => undefined),
        onInitModel: () => scopeModel.initModel(),
        updateModelValue: scopeModel.updateModelValue,
        updateModelValueInner: scopeModel.updateModelValueInner as UniformScope<ResultModel>['updateModelValueInner'],
        'onUpdate:modelValue': scopeModel.updateModelValueInner,
      }"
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

import {type Ref, type VNode, computed, inject, onUnmounted, provide, reactive, toRef, useId} from 'vue'

import {useLayerBusy, useLayerChanges} from '@/utils/Overlay'
import {isEqualArrObj} from '@/utils/utils'

import {useUniformField} from './use/useUniformField'
import {useUniformForm} from './use/useUniformForm'
import {useUniformModel} from './use/useUniformModel'
import {useUniformSubmit} from './use/useUniformSubmit'
import {wUniformStepperController, wUniformUnlistener, wUniformUpdater} from './utils/injection'
import {getChangedPayload} from './utils/utils'

import WEmptyComponent from '../EmptyComponent/WEmptyComponent.vue'

type PropsBase = {
  /** Key the form registers under with its parent form and with tabs. Generated when unset. */
  id?: string
  /** The model to edit. A field gets its parent's model with the scope and reads the value at `field`. */
  modelValue?: Model
  /** Initial model that `hasChanges` compares against, when the form has no copy of its own. */
  modelValueInit?: Model
  /** Key in the parent's model that this form or field edits. */
  field?: Field
  /** Builds the editable model from the given or loaded value. With it, the form keeps its own copy of the model instead of emitting `update:model-value`. */
  initData?: (value: InnerModel) => ResultModel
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
}>()

const id = props.id ?? useId()

const slots = defineSlots<{
  /** Renders the control of a field. Spread the scope onto it with `v-bind`: it carries the model, title, error message and states. */
  field?: (props: UniformScopeField<ResultModel>) => VNode[]
  /** Renders the fields of a form. Spread the scope onto each nested WUniform with `v-bind`; it also has `submit`, `submitting` and `hasChanges`. */
  default?: (props: UniformScope<ResultModel, InnerModel>) => VNode[]
}>()

const scopeSubmit = props.apiMethod ? useUniformSubmit<ResultModel, InnerModel>(
  () => {
    const value = scopeModel.modelValue.value

    if (!scopeForm || !(value instanceof Object) || props.fullPayload) return value

    const instances = Object.values(scopeForm.map.value)
    const payload = getChangedPayload<ResultModel>(value, scopeModel.modelValueInit.value, instances)

    // Saving each change on its own: an invalid field waits until it is fixed.
    if (props.async) {
      for (const item of instances) {
        if (!item.isValid && item.field !== undefined) delete payload[item.field as keyof ResultModel]
      }
    }

    return payload
  },
  props.apiMethod,
  (silent, includeMessage, onlyChanged) => scope?.validate(silent, includeMessage, onlyChanged),
  payload => scope?.invalidate(payload),
  result => emit('success', result),
  (result, payload, partial) => {
    if (partial) scopeModel.initFields(result, payload)
    else scopeModel.initModel(result ?? payload as unknown as InnerModel)
  },
  (onlyChanged, fields) => scope?.prepareMessage(onlyChanged, fields) ?? (() => void 0),
  () => props.noInit,
  () => props.async,
  () => props.fullPayload,
) : undefined

const scopeModel = useUniformModel(
  toRef(props, 'modelValue') as Ref<Model>,
  toRef(props, 'modelValueInit') as Ref<Model>,
  computed(() => props.field),
  props.useQueryFn as UseQueryDefault<InnerModel, QueryParams>,
  props.noParams ? undefined : toRef(() => props.queryParams),
  props.initData,
  props.confimGetter,
  () => props.async,
  (value, fields) => emit('update:model-value', value, fields),
  (): void => void scopeSubmit?.submit(),
  () => emit('init-model'),
  slots.field ? value => scopeField?.validateFieldOnUpdate(value) : undefined,
  slots.field ? (): void => scopeField?.cancelField() : undefined,
)

const scopeField = slots.field ? useUniformField(
  scopeModel.modelValue,
  scopeModel.modelValueInit,
  () => props.field,
  () => props.title,
  toRef(() => props.required),
  toRef(() => props.mandatory),
  props.validate,
  props.noChanges,
) : undefined

const scopeForm = slots.default ? useUniformForm(
  () => props.field,
  () => props.title,
  () => {
    const value = scopeModel.modelValue.value

    if (!Array.isArray(value)) return false

    const init = scopeModel.modelValueInit.value

    return !isEqualArrObj(value, Array.isArray(init) ? init : [])
  },
) : undefined

const scope = scopeField ?? scopeForm

if (scopeSubmit && scope) {
  provide(wUniformStepperController, {
    submit: scopeSubmit.submit,
    submitting: () => scopeSubmit.submitting.value,
    hasChanges: () => props.noChanges ? false : scope.hasChanges?.value ?? false,
    fullPayload: () => props.fullPayload,
  })

  // In an overlay, the form keeps it open while it saves, and has it ask before closing with unsaved changes — saved as they change with `async`, they never wait.
  useLayerBusy(() => scopeSubmit.submitting.value)
  useLayerChanges(() => !props.async && !props.noChanges && (scope.hasChanges?.value ?? false))
}

const updaterInjected = inject(wUniformUpdater, undefined)
const unlistenerInjected = inject(wUniformUnlistener, undefined)

updaterInjected?.(reactive({
  hasChanges: scope?.hasChanges ?? false,
  hasValue: (props.initHasValue !== undefined ? toRef(props, 'initHasValue') : scope?.hasValue ?? null) as Ref<boolean | null>,
  hasError: (props.initHasError !== undefined ? toRef(props, 'initHasError') : scope?.hasShownError ?? null) as Ref<boolean>,
  fullPayload: toRef(() => props.fullPayload),
  validate: scopeField?.validate,
}), id)

defineExpose({
  id,
  field: toRef(() => props.field),
  hasChanges: props.noChanges ? false : (scope?.hasChanges ?? false),
  hasValue: (props.initHasValue !== undefined ? toRef(props, 'initHasValue') : scope?.hasValue ?? null) as Ref<boolean | null>,
  isValid: scope?.isValid ?? false,
  hasShownError: (props.initHasError !== undefined ? toRef(props, 'initHasError') : scope?.hasShownError ?? null) as Ref<boolean>,
  fullPayload: props.fullPayload,
  validate: scope?.validate ?? (() => undefined),
  invalidate: scope?.invalidate ?? (() => void 0),
  getInvalidatePayload: scope?.getInvalidatePayload ?? (() => undefined),
  showMessage: scope?.showMessage ?? (() => void 0),
  prepareMessage: scope?.prepareMessage ?? (() => () => void 0),
  getFieldChanged: scope?.getFieldChanged ?? (() => false),

  modelValue: scopeModel.modelValue,
  updateModelValue: scopeModel.updateModelValue,
  updateModelValueInner: scopeModel.updateModelValueInner as InnerInstanceExpose<InnerModel, ResultModel>['updateModelValueInner'],
  skeleton: scopeModel.skeleton ?? toRef(() => props.skeleton),
  submit: scopeSubmit?.submit,
  submitting: scopeSubmit?.submitting ?? toRef(() => props.submitting),
  initModel: scopeModel.initModel,
} satisfies InnerInstanceExpose<InnerModel, ResultModel>)

onUnmounted(() => {
  unlistenerInjected?.(id)
  emit('unmounted', id)
})
</script>