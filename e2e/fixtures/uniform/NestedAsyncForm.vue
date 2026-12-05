<template>
  <!--
    An `async` form with a part edited as a form of its own, as app settings pages do: the filters are applied together,
    so a half-made filter is not saved. Applied, they are written into the form above, which saves them as any field.
    With `?innerAsync`, the form above saves on submit and the filters save each change into it instead.
  -->
  <WUniform
    :init-data="initData"
    :api-method="api.method"
    :async="!innerAsync"
    tag="div"
    class="grid max-w-md"
  >
    <template #default="scope">
      <WUniform
        v-bind="scope"
        field="name"
        title="Name"
        required
      >
        <template #field="scopeField">
          <WInput v-bind="scopeField" />
          <StateProbe
            name="name"
            :value="fieldState(scopeField)"
          />
        </template>
      </WUniform>

      <WUniform
        v-bind="scope"
        field="filters"
        :async="innerAsync"
        :init-data="copyFilters"
        :api-method="applyFilters"
        full-payload
        @success="scope.updateModelValueInner($event, ['filters'] as const)"
      >
        <template #default="scopeFilters">
          <WUniform
            v-bind="scopeFilters"
            field="status"
            title="Status"
          >
            <template #field="scopeField">
              <WInput v-bind="scopeField" />
              <StateProbe
                name="status"
                :value="fieldState(scopeField)"
              />
            </template>
          </WUniform>

          <WUniform
            v-bind="scopeFilters"
            field="owner"
            title="Owner"
            required
          >
            <template #field="scopeField">
              <WInput v-bind="scopeField" />
              <StateProbe
                name="owner"
                :value="fieldState(scopeField)"
              />
            </template>
          </WUniform>

          <WButton
            :disabled="!scopeFilters.hasChanges"
            @click="scopeFilters.submit?.()"
          >
            Apply filters
          </WButton>

          <StateProbe
            name="filters"
            :value="formState(scopeFilters)"
          />
        </template>
      </WUniform>

      <WButton
        :semantic-type="SemanticType.SECONDARY"
        @click="scope.submit?.()"
      >
        Save
      </WButton>

      <StateProbe
        name="form"
        :value="formState(scope)"
      />
    </template>
  </WUniform>

  <StateProbe
    name="calls"
    :value="api.calls.value"
  />
  <StateProbe
    name="filterCalls"
    :value="filterCalls"
  />
</template>

<script lang="ts" setup>
import {ref} from 'vue'

import {SemanticType} from 'eco-vue-js/dist/utils/SemanticType'

import WButton from 'eco-vue-js/dist/components/Button/WButton.vue'
import WInput from 'eco-vue-js/dist/components/Input/WInput.vue'
import WUniform from 'eco-vue-js/dist/components/Uniform/WUniform.vue'

import StateProbe from '../shared/StateProbe.vue'
import {fieldState, formState, hasParam, useMockApi} from '../shared/fixture'

type Filters = {status: string, owner: string}
type Report = {name: string, filters: Filters}

const INITIAL: Report = {name: 'Weekly', filters: {status: 'open', owner: 'ada'}}

const innerAsync = hasParam('innerAsync')

const api = useMockApi<Report>(INITIAL)

const filterCalls = ref<unknown[]>([])

const initData = (value: Partial<Report> = {}): Report => ({...INITIAL, ...value})

const copyFilters = (value: Filters = {status: '', owner: ''}): Filters => ({...value})

/** Saves nothing: returns the filters, for `@success` to write them into the form above. */
const applyFilters = (value: Partial<Filters>): Filters => {
  filterCalls.value.push({...value})

  return value as Filters
}
</script>
