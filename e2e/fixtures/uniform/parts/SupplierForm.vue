<template>
  <!--
    A form that works on its own, loading and saving its item, or nested in another form with `scope`.
    Nested, it saves into the form above with `updateModelValue`, so it sends the whole item with `fullPayload`.
  -->
  <WUniform
    v-bind="scope"
    :model-value="load ? undefined : scope?.modelValue"
    :use-query-fn="useSupplier"
    :query-params="supplierId"
    :init-data="copy"
    :full-payload="!!scope"
    :api-method="scope ? (value: Partial<Supplier>) => (scope?.updateModelValue(value as Supplier) as undefined) : save"
    tag="div"
  >
    <template #default="scopeSupplier">
      <WUniform
        v-bind="scopeSupplier"
        field="name"
        title="Supplier name"
        required
      >
        <template #field="scopeField">
          <WInput v-bind="scopeField" />
          <StateProbe
            name="supplier-name"
            :value="fieldState(scopeField)"
          />
        </template>
      </WUniform>

      <WButton
        :disabled="!scopeSupplier.hasChanges"
        @click="scopeSupplier.submit?.()"
      >
        Save supplier
      </WButton>

      <StateProbe
        name="supplier"
        :value="formState(scopeSupplier)"
      />
    </template>
  </WUniform>
</template>

<script lang="ts" setup>
import type {UniformScope} from 'eco-vue-js/dist/components/Uniform/types'
import type {UseQueryDefaultFn} from 'eco-vue-js/dist/utils/useDefaultQuery'

import WButton from 'eco-vue-js/dist/components/Button/WButton.vue'
import WInput from 'eco-vue-js/dist/components/Input/WInput.vue'
import WUniform from 'eco-vue-js/dist/components/Uniform/WUniform.vue'

import StateProbe from '../../shared/StateProbe.vue'
import {fieldState, formState} from '../../shared/fixture'

export type Supplier = {id: number, name: string}

defineProps<{
  supplierId: number
  useSupplier: UseQueryDefaultFn<Supplier, number>
  save: (value: Partial<Supplier>) => Promise<Supplier>
  /** Nested: the form above to save into. */
  scope?: UniformScope<Supplier>
  /** Nested: loads the item by its query, not taking the model of the form above. */
  load?: boolean
}>()

const copy = (value: Supplier = {id: 0, name: ''}): Supplier => ({...value})
</script>
