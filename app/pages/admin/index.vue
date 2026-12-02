<script setup lang="ts">
definePageMeta({layout:'admin-access',middleware:'admin'})
const { t } = useI18n()
useSeoMeta({title:()=>t('admin.brand'), robots:'noindex, nofollow'})
const pending = ref(false)
const failed = ref(false)
async function logout() {
  if (pending.value) return
  pending.value = true
  failed.value = false
  try {
    await $fetch('/api/admin/auth/logout',{method:'POST',body:{}})
    await navigateTo('/admin/connexion',{replace:true})
  } catch { failed.value = true }
  finally { pending.value = false }
}
</script>

<template>
  <section class="admin-home">
    <h1>{{ t('admin.brand') }}</h1>
    <p>{{ t('admin.dashboardCopy') }}</p>
    <button type="button" :disabled="pending" @click="logout">{{ t('admin.logout') }} <Icon name="ph:sign-out-bold" aria-hidden="true" /></button>
    <p v-if="failed" role="alert">{{ t('admin.errors.auth_unavailable') }}</p>
  </section>
</template>

<style scoped>
.admin-home { display:grid; gap:1rem; }
.admin-home h1 { font:600 clamp(2.4rem,5vw,4rem)/1.04 var(--street-font-display); }
.admin-home p { color:var(--street-text-muted); }
.admin-home button { min-height:50px; display:flex; align-items:center; justify-content:center; gap:.55rem; border-radius:.65rem; background:var(--street-action); color:var(--street-on-action); font-weight:800; }
</style>
