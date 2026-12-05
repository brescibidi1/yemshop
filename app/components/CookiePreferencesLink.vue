<script setup lang="ts">
import { storefront } from '~/data/storefront'

defineOptions({ inheritAttrs: false })
const open = useCookiePreferences()
function show(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  open.value = true
}
</script>

<template>
  <NuxtLink :to="storefront.cookies + '#preferences'" custom v-slot="{ href }">
    <a v-bind="$attrs" :href="href" aria-haspopup="dialog" aria-controls="shop-cookie-preferences" @click="show"><slot /></a>
  </NuxtLink>
</template>
