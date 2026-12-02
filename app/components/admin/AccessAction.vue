<script setup lang="ts">
defineProps<{ to?: string; pending?: boolean; submit?: boolean }>()
</script>

<template>
  <NuxtLink v-if="to" :to="to" class="access-action">
    <span class="action-label"><slot /></span>
    <span class="action-end" aria-hidden="true"><Icon name="ph:arrow-right-bold" /></span>
  </NuxtLink>
  <button v-else :type="submit ? 'submit' : 'button'" :disabled="pending" :aria-busy="pending || undefined" class="access-action">
    <span class="action-label"><slot /></span>
    <span class="action-end" aria-hidden="true"><Icon :name="pending ? 'ph:hourglass' : 'ph:arrow-right-bold'" /></span>
  </button>
</template>

<style scoped>
.access-action { --end:3.1rem; isolation:isolate; position:relative; display:grid; grid-template-columns:minmax(0,1fr) var(--end); align-items:stretch; width:100%; min-height:47px; overflow:hidden; border-radius:.56rem; background-color:var(--street-black); color:var(--street-cream); font-size:.84rem; font-weight:800; text-align:start; }
.action-label { align-self:center; padding:.48rem .65rem .48rem .82rem; }
.action-end { display:grid; place-items:center; padding-inline-start:.36rem; clip-path:polygon(22% 0,100% 0,100% 100%,0 100%); background-color:var(--street-accent); color:var(--street-black); transition:background-color .16s ease; }
.action-end .iconify { font-size:1.125rem; transition:transform .16s ease; }
.access-action:not(:disabled):hover .action-end { background-color:var(--street-action-hover); }
.access-action:not(:disabled):hover .iconify { transform:translateX(3px); }
.access-action:not(:disabled):active .iconify { transform:translateX(1px) scale(.92); }
.access-action:disabled { cursor:wait; }
.access-action:disabled .action-end { background-color:var(--street-accent-soft); }
.access-action:focus-visible { outline-offset:3px; }
@media(prefers-reduced-motion:reduce) {
  .action-end,.action-end .iconify { transition:none; }
  .access-action:not(:disabled) .iconify { transform:none; }
}
</style>
