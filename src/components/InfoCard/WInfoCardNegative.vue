<template>
  <div class="mt-2 rounded-2xl bg-surface-muted p-4">
    <div class="mb-2 font-normal text-balance text-accent">
      <IconDanger
        class="-mt-1 mr-2 inline"
        :class="infoCardIconSemanticTypeMap[semanticType ?? SemanticType.NEGATIVE]"
      />{{ title }}
    </div>

    <span class="font-normal text-balance text-description">
      <slot />
    </span>
  </div>
</template>

<script lang="ts" setup>
import IconDanger from '@/assets/icons/IconDanger.svg?component'

import {SemanticType} from '@/utils/SemanticType'

import {infoCardIconSemanticTypeMap} from './models/utils'

defineProps<{
  /** Heading of the card, after a warning icon. */
  title: string
  /** Color of the icon. Defaults to `NEGATIVE`. */
  semanticType?: SemanticType
}>()

defineSlots<{
  /** Description under the title. */
  default?: () => void
}>()
</script>