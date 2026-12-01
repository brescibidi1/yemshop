<script setup lang="ts">
import { NuxtLink } from '#components'

defineProps<{ featured?: boolean }>()
const { t } = useI18n()
const channels = useShopSocial()
</script>

<template>
  <section class="shop-social" :class="{ 'shop-social-featured': featured }" :aria-label="t('modern.socialHeading')">
    <h3 v-if="!featured">{{ t('modern.socialHeading') }}</h3>
    <ul>
      <li v-for="channel in channels" :key="channel.id">
        <component :is="channel.url ? NuxtLink : 'button'"
          v-bind="channel.url ? { to: channel.url, external: true } : { type: 'button', disabled: true }"
          :aria-label="channel.name">
          <Icon :name="'shop-brand:' + channel.id" mode="svg" aria-hidden="true" />
          <span v-if="featured">{{ channel.name }}</span>
          <Icon v-if="featured" name="ph:arrow-up-right" aria-hidden="true" class="shop-social-arrow" />
        </component>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.shop-social h3 { font:600 1.05rem/1.2 var(--street-font-display); }
.shop-social ul { display:flex; flex-wrap:wrap; gap:.55rem; margin-top:.65rem; }
.shop-social li > :is(a, button) { display:grid; place-items:center; width:44px; height:44px; border:1px solid currentColor; border-radius:50%; font-size:20px; }
.shop-social li > a { transition:background-color .16s,color .16s,border-color .16s; }
.shop-social li > a:hover { background:var(--street-accent); border-color:var(--street-accent); color:#181818; }
.shop-social-featured ul { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:.5rem; margin:0; }
.shop-social-featured li > :is(a, button) { position:relative; grid-template-rows:1fr auto; justify-items:start; align-items:start; min-height:6.5rem; width:100%; height:100%; padding:.82rem .7rem .72rem; border:1px solid #55504d; border-radius:10px; background:#242120; color:#fff; text-align:start; }
.shop-social-featured li > :is(a, button) > span { align-self:end; font-size:clamp(.72rem,1vw,.9rem); font-weight:720; }
.shop-social-featured li > :is(a,button) > .iconify:first-child { font-size:clamp(1.2rem,2vw,1.65rem); }
.shop-social-featured .shop-social-arrow { position:absolute; inset:.8rem .65rem auto auto; color:#f69a6e; font-size:.84rem; transition:transform .16s ease; }
.shop-social-featured li > a:hover .shop-social-arrow { transform:translate(2px,-2px); color:inherit; }
.shop-social-featured li > a:active { background:#f6b095; color:#181818; }
.shop-social-featured li > button:disabled { cursor:default; }
@media (min-width:701px) and (max-width:900px) {
  .shop-social-featured ul { grid-template-columns:1fr; }
  .shop-social-featured li > :is(a,button) { min-height:44px; grid-template-rows:1fr; grid-template-columns:1.2rem 1fr; align-items:center; gap:.6rem; }
  .shop-social-featured li > :is(a,button) > span { align-self:center; }
}
@media(max-width:700px) {
  .shop-social-featured li > :is(a,button) { min-height:5.15rem; }
}
@media(prefers-reduced-motion:reduce) { .shop-social li > a,.shop-social-arrow { transition:none; } }
</style>
