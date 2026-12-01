<script setup lang="ts">
const { t } = useI18n()
const channels = useShopSocial()
</script>

<template>
  <section class="shop-social" :aria-label="t('modern.socialHeading')">
    <h3>{{ t('modern.socialHeading') }}</h3>
    <ul>
      <li v-for="channel in channels" :key="channel.id">
        <NuxtLink v-if="channel.url" :to="channel.url" external :aria-label="channel.name" :title="channel.name">
          <Icon :name="'shop-brand:' + channel.id" mode="svg" aria-hidden="true" />
        </NuxtLink>
        <button v-else type="button" disabled :aria-label="channel.name">
          <Icon :name="'shop-brand:' + channel.id" mode="svg" aria-hidden="true" />
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.shop-social h3 { font:740 1.05rem/1.1 var(--street-font-display); }
.shop-social ul { display:flex; flex-wrap:wrap; gap:.55rem; margin-top:.65rem; }
.shop-social li > :is(a, button) { display:grid; place-items:center; width:44px; height:44px; border:1px solid currentColor; border-radius:50%; font-size:20px; }
.shop-social li > a { transition:background-color .16s,color .16s,border-color .16s; }
.shop-social li > a:hover { background:var(--street-accent); border-color:var(--street-accent); color:#181818; }
@media(prefers-reduced-motion:reduce) { .shop-social li > a { transition:none; } }
</style>
