<script setup lang="ts">
import { storefront } from '~/data/storefront'
import type { SizeGuideSection } from '~/composables/useShopSizeGuide'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ section?: SizeGuideSection; product?: string }>()
const { show } = useShopSizeGuide()
function activate(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  show(props.section, props.product)
}
</script>

<template>
  <NuxtLink :to="{ path: storefront.sizing, query: section ? { categorie: section } : {} }" custom v-slot="{ href }">
    <a v-bind="$attrs" :href="href" aria-haspopup="dialog" aria-controls="shop-size-guide" @click="activate"><slot /></a>
  </NuxtLink>
</template>
