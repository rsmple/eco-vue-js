<template>
  <WUniform
    :init-data="initData"
    :api-method="api.method"
    tag="div"
    class="grid max-w-md"
  >
    <template #default="scope">
      <WUniform
        v-bind="scope"
        field="items"
        title="Items"
      >
        <template #default="scopeItems">
          <ul>
            <li
              v-for="(item, key, index) in scopeItems.modelValueList"
              :key="key"
              :title="key"
              class="flex gap-2"
            >
              <span>{{ item.name }}</span>

              <WUniform
                v-bind="scopeItems"
                :field="index"
              >
                <template #default="scopeItem">
                  <WUniform
                    v-bind="scopeItem"
                    field="name"
                    :title="`Name ${ index }`"
                  >
                    <template #field="scopeField">
                      <WInput v-bind="scopeField" />

                      <StateProbe
                        :name="`item-${ index }`"
                        :value="fieldState(scopeField)"
                      />
                    </template>
                  </WUniform>
                </template>
              </WUniform>

              <WButton
                :semantic-type="SemanticType.SECONDARY"
                @click="scopeItems.unselect(item)"
              >
                Remove {{ item.name }}
              </WButton>
            </li>
          </ul>

          <div class="flex gap-2">
            <WButton
              :semantic-type="SemanticType.SECONDARY"
              @click="scopeItems.select({name: nextName()})"
            >
              Add
            </WButton>

            <WButton
              :semantic-type="SemanticType.SECONDARY"
              @click="scopeItems.updateModelValue([...scopeItems.modelValue].reverse())"
            >
              Reverse
            </WButton>
          </div>

          <StateProbe
            name="items"
            :value="{...formState(scopeItems), keys: Object.keys(scopeItems.modelValueList)}"
          />
        </template>
      </WUniform>

      <WUniform
        v-bind="scope"
        field="tags"
        title="Tags"
      >
        <template #default="scopeTags">
          <div
            v-for="(tag, key, index) in scopeTags.modelValueList"
            :key="key"
            :title="key"
            role="group"
          >
            <WUniform
              v-bind="scopeTags"
              :field="index"
              :title="`Tag ${ index }`"
            >
              <template #field="scopeField">
                <WInput v-bind="scopeField" />

                <StateProbe
                  :name="`tag-${ index }`"
                  :value="fieldState(scopeField)"
                />
              </template>
            </WUniform>

            <WButton
              :semantic-type="SemanticType.SECONDARY"
              @click="scopeTags.unselect(tag)"
            >
              Remove tag {{ tag }}
            </WButton>
          </div>

          <StateProbe
            name="tags"
            :value="{...formState(scopeTags), keys: Object.keys(scopeTags.modelValueList)}"
          />
        </template>
      </WUniform>

      <WUniform
        v-bind="scope"
        field="meta"
        title="Meta"
      >
        <template #field="scopeMeta">
          <div class="flex gap-2">
            <WButton
              :semantic-type="SemanticType.SECONDARY"
              @click="scopeMeta.updateModelValue(copyMeta(scopeMeta.modelValue))"
            >
              Copy meta
            </WButton>

            <WButton
              :semantic-type="SemanticType.SECONDARY"
              @click="scopeMeta.updateModelValue({...scopeMeta.modelValue, labels: [...scopeMeta.modelValue.labels].reverse()})"
            >
              Swap labels
            </WButton>

            <WButton
              :semantic-type="SemanticType.SECONDARY"
              @click="scopeMeta.updateModelValue({...scopeMeta.modelValue, labels: scopeMeta.modelValue.labels.map(() => scopeMeta.modelValue.labels[0]!)})"
            >
              Repeat first label
            </WButton>

            <WButton
              :semantic-type="SemanticType.SECONDARY"
              @click="scopeMeta.updateModelValue({...scopeMeta.modelValue, note: undefined})"
            >
              Clear note
            </WButton>
          </div>

          <StateProbe
            name="meta"
            :value="fieldState(scopeMeta)"
          />
        </template>
      </WUniform>

      <WButton
        :disabled="!scope.hasChanges"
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
</template>

<script lang="ts" setup>
import {SemanticType} from 'eco-vue-js/dist/utils/SemanticType'

import WButton from 'eco-vue-js/dist/components/Button/WButton.vue'
import WInput from 'eco-vue-js/dist/components/Input/WInput.vue'
import WUniform from 'eco-vue-js/dist/components/Uniform/WUniform.vue'

import StateProbe from '../shared/StateProbe.vue'
import {fieldState, formState, useMockApi} from '../shared/fixture'

type Item = {name: string}
type Meta = {labels: string[], rows: {cell: {marks: {x: number}[]}}[], note?: string}
type Model = {items: Item[], tags: string[], meta: Meta}

const INITIAL: Model = {items: [{name: 'a'}, {name: 'b'}, {name: 'c'}], tags: ['x', 'y', 'z'], meta: {labels: ['p', 'q'], rows: [{cell: {marks: [{x: 1}]}}]}}

const api = useMockApi<Model>(INITIAL)

let added = 0

const nextName = () => `new ${ ++added }`

const copyMeta = (meta: Meta): Meta => JSON.parse(JSON.stringify(meta)) as Meta

const initData = (value: Partial<Model> = {}): Model => ({
  items: (value.items ?? INITIAL.items).map(item => ({...item})),
  tags: [...value.tags ?? INITIAL.tags],
  meta: copyMeta(value.meta ?? INITIAL.meta),
})
</script>
