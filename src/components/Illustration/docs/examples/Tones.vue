<template>
  <div class="grid grid-cols-3 gap-4 sm:grid-cols-6">
    <div
      v-for="type in Object.values(SemanticType)"
      :key="type"
      class="flex flex-col items-center gap-1"
    >
      <IllustrationHealthyPlant
        :semantic-type="type"
        class="w-24"
      />

      <span class="text-xs text-description">{{ type }}</span>
    </div>
  </div>
</template>

<script lang="ts" setup>
import {SemanticType} from 'eco-vue-js/dist/utils/SemanticType'

import IllustrationHealthyPlant from './parts/IllustrationHealthyPlant.vue'
</script>
