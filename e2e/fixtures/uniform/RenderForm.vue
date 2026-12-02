<template>
  <WUniform
    v-if="shown"
    ref="form"
    :init-data="initData"
    :api-method="save"
  >
    <template #default="scope">
      {{ tick('root') }}
      <StateProbe
        name="form"
        :value="{hasChanges: scope.hasChanges}"
      />

      <WUniform
        v-for="group in GROUPS"
        :key="group"
        v-bind="scope"
        :field="group"
      >
        <template #default="scopeGroup">
          {{ tick('group') }}
          <WUniform
            v-bind="scopeGroup"
            field="inner"
          >
            <template #default="scopeInner">
              {{ tick('inner') }}
              <WUniform
                v-bind="scopeInner"
                field="x"
                :title="`X ${ group }`"
                required
              >
                <template #field="scopeField">
                  {{ tick('leaf') }}
                  <WInput v-bind="scopeField" />
                </template>
              </WUniform>

              <WUniform
                v-bind="scopeInner"
                field="y"
                :title="`Y ${ group }`"
              >
                <template #field="scopeField">
                  {{ tick('leaf') }}
                  <WInput v-bind="scopeField" />
                </template>
              </WUniform>
            </template>
          </WUniform>
        </template>
      </WUniform>
    </template>
  </WUniform>

  <StateProbe
    name="calls"
    :value="0"
  />
</template>

<script lang="ts" setup>
import {nextTick, ref, useTemplateRef} from 'vue'

import WInput from 'eco-vue-js/dist/components/Input/WInput.vue'
import WUniform from 'eco-vue-js/dist/components/Uniform/WUniform.vue'

import StateProbe from '../shared/StateProbe.vue'
import {exposeControls} from '../shared/fixture'

/** Enough groups that a level re-rendering with its siblings shows as a count far above one. */
const GROUPS = Array.from({length: 20}, (_, index) => `g${ index }`)

type Model = Record<string, {inner: {x: string, y: string}}>

const initData = (): Model => Object.fromEntries(GROUPS.map(group => [group, {inner: {x: 'a', y: 'b'}}]))

const save = (payload: Partial<Model>) => payload as Model

const shown = ref(false)

/** Renders of the slots of each kind of level, counted outside reactivity so counting does not render. */
const counts: Record<string, number> = {}

const tick = (name: string): string => {
  counts[name] = (counts[name] ?? 0) + 1

  return ''
}

const formRef = useTemplateRef('form')

/** Runs the action, waits for the renders it causes, and returns the renders counted since the last call. */
const measure = async (fn: () => unknown): Promise<Record<string, number>> => {
  for (const key of Object.keys(counts)) delete counts[key]

  await fn()
  await nextTick()
  await new Promise(resolve => setTimeout(resolve))

  return {...counts}
}

exposeControls({
  /** Starts counting for an action the test does in the page, such as typing; `counts` returns the renders since. */
  startCounting: () => void Object.keys(counts).forEach(key => delete counts[key]),
  counts: () => ({...counts}),
  mount: () => measure(() => shown.value = true),
  /** Writes a leaf by its path, as typing in it does. */
  write: (group: string, value: string) => measure(() => formRef.value?.updateModelValueInner(value as never, [group, 'inner', 'x'] as never)),
  validate: () => measure(() => formRef.value?.validate(true, true)),
  initModel: () => measure(() => formRef.value?.initModel()),
})
</script>
