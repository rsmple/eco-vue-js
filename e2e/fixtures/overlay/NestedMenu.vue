<template>
  <WDropdownAdaptive
    :is-open="isOpen"
    @close="isOpen = false"
  >
    <template #toggle>
      <WButton
        class="w-max"
        @click="isOpen = !isOpen"
      >
        Open panel
      </WButton>
    </template>

    <template #content>
      <div class="p-4">
        <WDropdownAdaptive
          :is-open="isMenuOpen"
          @close="isMenuOpen = false"
        >
          <template #toggle>
            <WButton @click="isMenuOpen = !isMenuOpen">
              Plant: {{ plant }}
            </WButton>
          </template>

          <template #content>
            <div class="p-2">
              <!-- Closes the menu on the click itself, before the click reaches the document. -->
              <WMenuItem
                v-for="item in PLANTS"
                :key="item"
                @click="plant = item; isMenuOpen = false"
              >
                {{ item }}
              </WMenuItem>
            </div>
          </template>
        </WDropdownAdaptive>
      </div>
    </template>
  </WDropdownAdaptive>

  <StateProbe
    name="open"
    :value="{panel: isOpen, menu: isMenuOpen, plant}"
  />
</template>

<script lang="ts" setup>
import {ref} from 'vue'

import WButton from 'eco-vue-js/dist/components/Button/WButton.vue'
import WDropdownAdaptive from 'eco-vue-js/dist/components/DropdownMenu/WDropdownAdaptive.vue'
import WMenuItem from 'eco-vue-js/dist/components/MenuItem/WMenuItem.vue'

import StateProbe from '../shared/StateProbe.vue'

const PLANTS = ['Basil', 'Mint']

const isOpen = ref(false)
const isMenuOpen = ref(false)
const plant = ref(PLANTS[0]!)
</script>
