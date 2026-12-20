<template>
  <component
    :is="allowResize ? HeaderItemResizer : 'div'"
    v-bind="allowResize ? {
      'onSave:width': () => $emit('save:width'),
      'onUpdate:width': (value: number) => $emit('update:width', value),
    } : (undefined as never)"
    class="overflow-hidden text-description select-none last-not:pr-3 first-not:pl-3"
    :style="styleValue"
  >
    <component
      :is="$slots.actions ? 'div' : WEmptyComponent"
      :class="$slots.actions ? 'flex size-full items-center gap-2' : undefined"
    >
      <component
        :is="allowSort ? 'button' : 'div'"
        class="group flex gap-2 overflow-clip"
        :class="{
          'size-full': !$slots.actions,
          'h-full min-w-0 flex-1': $slots.actions,
          'cursor-pointer': allowSort,
          [itemClass ?? '']: true,
          'items-center font-semibold whitespace-nowrap': !itemClass,
        }"
        @click="allowSort && setOrdering()"
      >
        <div
          :class="allowSort ? 'group-hover:underline' : undefined"
          class="overflow-hidden"
        >
          <slot>
            {{ title }}
          </slot>
        </div>

        <Transition
          v-if="allowSort"
          enter-active-class="transition-opacity"
          leave-active-class="transition-opacity"
          enter-from-class="opacity-0"
          leave-to-class="opacity-0"
        >
          <div
            v-if="index !== -1"
            class="flex items-center gap-1"
          >
            <IconBack
              class="square-3 motion-safe:transition-transform"
              :class="{
                'rotate-90': ordering[index]?.order === 'ASC',
                '-rotate-90': ordering[index]?.order === 'DESC',
              }"
            />

            <div v-if="ordering.length > 1">
              {{ index + 1 }}
            </div>
          </div>
        </Transition>
      </component>

      <slot name="actions" />
    </component>
  </component>
</template>

<script lang="ts" setup generic="Field">
import {computed} from 'vue'

import WEmptyComponent from '@/components/EmptyComponent/WEmptyComponent.vue'

import IconBack from '@/assets/icons/IconBack.svg?component'

import {Order, type OrderItem} from '@/utils/order'

import HeaderItemResizer from './components/HeaderItemResizer.vue'

const props = defineProps<{
  /** Title of the column. The default slot replaces it. */
  title?: string
  /** Ordering field of the column. Without it, the title isn't a sort button. */
  field: Field
  /** Current ordering, to show the column's direction and position in it. */
  ordering: OrderItem<Field>[]
  /** Turns sorting off. */
  disabled?: boolean
  /** Adds a handle to resize the column. */
  allowResize?: boolean
  /** Class of the title, replacing the default bold one-line style. */
  itemClass?: string
  /** Style of the column, such as its sticky offsets. */
  styleValue: Record<string, string | undefined> | undefined
}>()

const emit = defineEmits<{
  /** The column is being resized to this width. */
  (e: 'update:width', value: number): void
  /** Resizing ended, to save the width. */
  (e: 'save:width'): void
  /** The title was clicked: descending, then ascending, then off. Other columns stay in the ordering after it. */
  (e: 'update:ordering', value: OrderItem<Field>[]): void
}>()

defineSlots<{
  /** Title of the column, replacing `title`. */
  default?: () => void
  /** Controls after the title, such as a period switch. Clicking them does not sort. */
  actions?: () => void
}>()

const allowSort = computed(() => !props.disabled && !!props.field)

const index = computed(() => props.ordering.findIndex(item => item.field === props.field))

const setOrdering = (): void => {
  const newOrdering: OrderItem<Field>[] = props.ordering.slice()
  
  if (index.value === -1) {
    newOrdering.push({field: props.field, order: Order.DESC})
  } else if (newOrdering[index.value]!.order === Order.DESC) {
    newOrdering[index.value]!.order = Order.ASC
  } else {
    newOrdering.splice(index.value, 1)
  }
  
  emit('update:ordering', newOrdering)
}
</script>
