<template>
  <WUniform
    ref="form"
    :init-data="getInitData"
    :api-method="submitImport"
    full-payload
  >
    <template #default="scope">
      <WSection>
        <WInfoCardNegative
          v-if="readonly && readonlyText"
          :title="getText('importReadonly')"
          class="mb-10 w-max max-w-full"
        >
          {{ readonlyText }}
        </WInfoCardNegative>

        <WUniform
          v-bind="scope"
          field="file"
          :title="getText('importFileTitle')"
          :validate="validateFile"
        >
          <template #field="scopeField">
            <WFilePicker
              v-bind="scopeField"
              :description="fileHint ?? getText('importFileHint')"
              :readonly="readonly"
              accept=".json"
              @update:model-value="readFile"
            />
          </template>
        </WUniform>

        <WUniform
          v-if="$slots.fields"
          v-bind="scope"
          field="extra"
        >
          <template #default="scopeExtra">
            <slot
              name="fields"
              v-bind="(scopeExtra as UniformScope<Extra>)"
            />
          </template>
        </WUniform>

        <div
          v-if="itemsCount !== 0"
          class="text-description text-xs"
        >
          {{ getCountText('importItemsCount', itemsCount) }}
        </div>

        <div class="flex flex-col gap-6 sm:flex-row">
          <WButton
            :to="listTo"
            :semantic-type="SemanticType.SECONDARY"
            :disabled="formRef?.submitting"
            class="flex-1"
          >
            {{ getText('cancel') }}
          </WButton>

          <WButton
            :semantic-type="SemanticType.PRIMARY"
            :disabled="readonly || itemsCount === 0"
            :loading="formRef?.submitting"
            class="flex-1"
            @click="formRef?.submit?.()"
          >
            {{ submitText(itemsCount) }}
          </WButton>
        </div>
      </WSection>

      <WUniform
        v-bind="scope"
        field="items"
      >
        <template #default="scopeItems">
          <slot
            name="list"
            :use-query-fn="useQueryFn"
            :uniform-scope="(scopeItems as UniformScope<Item[]>)"
            :form-field-getter="formFieldGetter"
          />
        </template>
      </WUniform>
    </template>
  </WUniform>
</template>

<script lang="ts" setup generic="Item extends QueryModel, Extra extends Record<string, unknown> = Record<string, never>">
import type {UniformInstanceExpose, UniformScope} from '@/components/Uniform/types'
import type {QueryModel} from '@/utils/queryCache'
import type {RouteLocationRaw} from 'vue-router'

import {useQueryClient} from '@tanstack/vue-query'
import {computed, nextTick, onBeforeUnmount, useTemplateRef} from 'vue'

import WButton from '@/components/Button/WButton.vue'
import WFilePicker from '@/components/FilePicker/WFilePicker.vue'
import WInfoCardNegative from '@/components/InfoCard/WInfoCardNegative.vue'
import WSection from '@/components/Surface/WSection.vue'
import WUniform from '@/components/Uniform/WUniform.vue'

import {useOptionalRouter} from '@/composables/useOptionalRouter'
import {Notify} from '@/utils/Notify'
import {SemanticType} from '@/utils/SemanticType'
import {ApiError} from '@/utils/api'
import {readJsonListFile} from '@/utils/importFile'
import {getCountText, getText} from '@/utils/texts'
import {type UseQueryDefaultFn, makeQueryPaginated} from '@/utils/useDefaultQuery'

type FormModel = {
  file: File[]
  items: Item[]
  extra: Extra
}

const MEGABYTE = 1024 * 1024

const props = withDefaults(
  defineProps<{
    /** Query key of the preview list; the list slot reads the picked items through `useQueryFn`. */
    queryKey: string
    /** Turns one item of the file into an item of the list, or `undefined` when it doesn't belong to it. See `makeImportItemParser`. */
    parseItem: (value: unknown) => Item | undefined
    /** Saves all items at once. A rejected `ApiError` whose data is an array of per-item errors is shown on the rows. */
    importMethod: (items: Item[], extra: Extra) => Promise<unknown>
    /** Text of the submit button, e.g. `Import 3 plants`. */
    submitText: (count: number) => string
    /** Title of the notification after a successful import. */
    successText: (count: number) => string
    /** The list page: the cancel button and the redirect after a successful import go there. */
    listTo: RouteLocationRaw
    /** Hint in the empty drop zone. Defaults to the `importFileHint` text. */
    fileHint?: string
    /** Largest file to read, in megabytes. */
    maxSizeMb?: number
    /** Initial value of the fields in the `fields` slot, applied to every item by `importMethod`. */
    initExtra?: () => Extra
    /** Disables the file picker and the submit button, e.g. without the permission to create items. */
    readonly?: boolean
    /** Why the import is not available, shown above the file picker while `readonly`. */
    readonlyText?: string
  }>(),
  {
    fileHint: undefined,
    maxSizeMb: 1,
    initExtra: undefined,
    readonlyText: undefined,
  },
)

defineSlots<{
  /** Fields that apply to every imported item, bound to `extra`. */
  fields?: (props: UniformScope<Extra>) => unknown
  /** The preview list. Pass `useQueryFn` to the list, and `uniformScope` with `formFieldGetter` to show the server's per-item errors on the rows. */
  list: (props: {
    useQueryFn: UseQueryDefaultFn<PaginatedResponse<Item>, {page?: number}>
    uniformScope: UniformScope<Item[]>
    formFieldGetter: (item: Item, index: number) => string
  }) => unknown
}>()

const router = useOptionalRouter()
const queryClient = useQueryClient()

const formRef = useTemplateRef<UniformInstanceExpose<FormModel, FormModel>>('form')

const itemsCount = computed(() => formRef.value?.modelValue.items.length ?? 0)

const getInitData = (): FormModel => ({file: [], items: [], extra: props.initExtra?.() ?? {} as Extra})

const setItems = (items: Item[]) => {
  formRef.value?.updateModelValueInner(items, ['items'] as const)

  queryClient.refetchQueries({queryKey: [props.queryKey]})
}

const useQueryFn = makeQueryPaginated<Item, {page?: number}>(props.queryKey, () => formRef.value?.modelValue.items ?? [], setItems)

const formFieldGetter = (_item: Item, index: number) => index.toString()

const validateFile = (value: unknown): string | undefined => {
  const file = Array.isArray(value) ? value[0] : undefined

  if (file instanceof File && file.size > props.maxSizeMb * MEGABYTE) return getCountText('importFileTooLarge', props.maxSizeMb)

  return undefined
}

const showFileError = (file: string) => {
  nextTick().then(() => nextTick().then(() => formRef.value?.invalidate({file})))
}

const readFile = async (files: File[]) => {
  const file = files[0]

  if (!file || validateFile(files)) {
    setItems([])
    return
  }

  const {items, error} = await readJsonListFile(file, props.parseItem)

  setItems(items ?? [])

  if (error) showFileError(error)
  else formRef.value?.initModel()
}

let timeout: number | undefined

const submitImport = async (payload: Partial<FormModel>): Promise<FormModel | undefined> => {
  const items = payload.items ?? []

  try {
    await props.importMethod(items, payload.extra ?? {} as Extra)
  } catch (error) {
    if (error instanceof ApiError && Array.isArray(error.response?.data)) {
      error.response.data = {items: error.response.data}
    }

    throw error
  }

  Notify.success({title: props.successText(items.length)})

  queryClient.removeQueries({queryKey: [props.queryKey]})

  timeout = window.setTimeout(() => {
    timeout = undefined

    router.push(props.listTo)
  }, 500)

  return formRef.value?.modelValue
}

onBeforeUnmount(() => {
  if (timeout) clearTimeout(timeout)
})
</script>
