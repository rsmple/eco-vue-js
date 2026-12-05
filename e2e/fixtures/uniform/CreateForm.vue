<template>
  <!--
    A form that creates its item, then edits it: it loads by `itemId`, unset until the create returns the new item.
    The query is disabled without an id, so the form starts from the defaults of `initData`, with no skeletons.
    `initData` is written as create forms usually are: it gets `undefined` while there is no item, and its defaults hold a
    new draft key on each call, so the model and the initial model must come from one call.
    The query takes a number: undefined is passed as one, as it is the params check that disables the query.
  -->
  <WUniform
    :use-query-fn="useContact"
    :query-params="itemId as number"
    :init-data="initData"
    :api-method="save"
    tag="div"
    class="grid max-w-md"
    @success="created"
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
        field="city"
        title="City"
      >
        <template #field="scopeField">
          <WInput v-bind="scopeField" />
          <StateProbe
            name="city"
            :value="fieldState(scopeField)"
          />
        </template>
      </WUniform>

      <WButton @click="scope.submit?.()">
        {{ itemId === undefined ? 'Create' : 'Save' }}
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
    name="loads"
    :value="loads"
  />
  <StateProbe
    name="itemId"
    :value="itemId ?? null"
  />
</template>

<script lang="ts" setup>
import {ref} from 'vue'

import {createDefaultQuery} from 'eco-vue-js/dist/utils/useDefaultQuery'

import WButton from 'eco-vue-js/dist/components/Button/WButton.vue'
import WInput from 'eco-vue-js/dist/components/Input/WInput.vue'
import WUniform from 'eco-vue-js/dist/components/Uniform/WUniform.vue'

import StateProbe from '../shared/StateProbe.vue'
import {exposeControls, fieldState, formState, useMockApi} from '../shared/fixture'

type Contact = {id?: number, name: string, city: string, note: string, draftKey?: number}

const DEFAULTS: Contact = {name: '', city: '', note: ''}

const copy = <Value>(value: Value): Value => JSON.parse(JSON.stringify(value)) as Value

// The server's copy of the item, once created, with a note it adds on its own.
const db: Record<number, Contact> = {}

// Each load waits for `fixture.load()`, so the tests see the form while the created item loads.
const loads = ref<{id: number, status: 'pending' | 'done'}[]>([])
const pendingLoads: {index: number, id: number, resolve: (value: Contact) => void}[] = []

const useContact = createDefaultQuery(
  'fixture-contact',
  'single',
  undefined,
  ({queryKey}) => new Promise<Contact>(resolve => {
    const id = queryKey[2] as number

    loads.value.push({id, status: 'pending'})
    pendingLoads.push({index: loads.value.length - 1, id, resolve})
  }),
  (value: unknown): value is number => typeof value === 'number',
)

const itemId = ref<number>()

// `save()` resolves with the stored item merged with the payload: the created item, with the id the server gave it.
const api = useMockApi<Contact>({id: 7, ...DEFAULTS, note: 'Added by the server'})

const save = (payload: Partial<Contact>) => api.method(payload) as Promise<Contact>

let draftCount = 0

const getDraft = (): Contact => ({...DEFAULTS, draftKey: ++draftCount})

const initData = (value: Contact | undefined): Contact => value ? copy(value) : getDraft()

/** The form now edits the created item, as a create page that moves to the item's page does. */
const created = (value: Contact) => {
  if (itemId.value !== undefined || value.id === undefined) return

  db[value.id] = copy(value)
  itemId.value = value.id
}

exposeControls({
  load: () => {
    const item = pendingLoads.shift()

    if (!item) throw new Error('No pending load')

    loads.value[item.index]!.status = 'done'
    item.resolve(copy(db[item.id]!))
  },
})
</script>
