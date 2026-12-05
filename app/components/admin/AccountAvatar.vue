<script setup lang="ts">
import type { AdminAccount } from '~~/shared/admin-validation'

const props = defineProps<{ account?: AdminAccount; preview?: string }>()
const failed = ref<string>()
const src = computed(() => props.preview || (props.account?.avatarVersion
  ? '/api/admin/account/avatar?v=' + encodeURIComponent(props.account.avatarVersion)
  : ''))
const initials = computed(() => {
  const name = props.account?.name.trim() || props.account?.email.split('@')[0]
  return name?.split(/[\s._-]+/u).filter(Boolean).slice(0, 2)
    .map(part => Array.from(part)[0]).join('').toLocaleUpperCase('fr')
})
watch(src, () => { failed.value = undefined })
</script>

<template>
  <span class="workspace-avatar" aria-hidden="true">
    <img v-if="src && src !== failed" :key="src" :src="src" alt="" decoding="async" @error="failed = src">
    <template v-else-if="initials">{{ initials }}</template>
    <Icon v-else name="solar:user-circle-linear" mode="svg" aria-hidden="true" />
  </span>
</template>

<style scoped>
.workspace-avatar { overflow:hidden; }
.workspace-avatar > img { width:100%; height:100%; object-fit:cover; }
</style>
