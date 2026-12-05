<template>
  <SupplierForm
    v-if="mode === 'root'"
    :supplier-id="1"
    :use-supplier="useSupplier"
    :save="api.method as (value: Partial<Supplier>) => Promise<Supplier>"
  />

  <WUniform
    v-else
    :init-data="initData"
    :api-method="orderApi.method"
    tag="div"
    class="grid max-w-md"
  >
    <template #default="scope">
      <WUniform
        v-bind="scope"
        field="supplier"
      >
        <template #default="scopeSupplier">
          <SupplierForm
            :supplier-id="2"
            :use-supplier="useSupplier"
            :save="api.method as (value: Partial<Supplier>) => Promise<Supplier>"
            :scope="scopeSupplier"
            :load="mode === 'nestedQuery'"
          />
        </template>
      </WUniform>

      <WButton @click="scope.submit?.()">
        Save order
      </WButton>

      <WButton @click="scope.doValidate()">
        Validate order
      </WButton>

      <StateProbe
        name="order"
        :value="formState(scope)"
      />
    </template>
  </WUniform>

  <StateProbe
    name="calls"
    :value="api.calls.value"
  />
  <StateProbe
    name="orderCalls"
    :value="orderApi.calls.value"
  />
  <StateProbe
    name="loads"
    :value="loads"
  />
</template>

<script lang="ts" setup>
import {ref} from 'vue'

import {createDefaultQuery} from 'eco-vue-js/dist/utils/useDefaultQuery'

import WButton from 'eco-vue-js/dist/components/Button/WButton.vue'
import WUniform from 'eco-vue-js/dist/components/Uniform/WUniform.vue'

import SupplierForm, {type Supplier} from './parts/SupplierForm.vue'

import StateProbe from '../shared/StateProbe.vue'
import {exposeControls, fixtureParams, formState, useMockApi} from '../shared/fixture'

type Order = {title: string, supplier: Supplier}

/** `root`: the supplier form on its own. `nested`: in an order, taking its supplier. `nestedQuery`: in an order, loading its own supplier. */
const mode = fixtureParams().get('mode') ?? 'root'

const db: Record<number, Supplier> = {
  1: {id: 1, name: 'Acme'},
  2: {id: 2, name: 'Globex'},
}

const loads = ref<number[]>([])

const useSupplier = createDefaultQuery(
  'fixture-supplier',
  'single',
  undefined,
  ({queryKey}) => {
    const id = queryKey[2] as number

    loads.value.push(id)

    return Promise.resolve({...db[id]!})
  },
  (value: unknown): value is number => typeof value === 'number',
)

const api = useMockApi<Supplier>(db[1]!)
const orderApi = useMockApi<Order>({title: 'Order 1', supplier: {id: 3, name: 'Initech'}}, 'order.')

const initData = (value: Partial<Order> = {}): Order => ({title: 'Order 1', supplier: {id: 3, name: 'Initech'}, ...value})

exposeControls({})
</script>
