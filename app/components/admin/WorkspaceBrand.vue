<script setup lang="ts">
const lightLogo = useRuntimeConfig().public.lightLogoUrl
const assetFailed = ref(false)
const inkId = useId()
</script>

<template>
  <div class="workspace-brand">
    <img v-if="lightLogo && !assetFailed" :src="lightLogo" class="workspace-wordmark"
      alt="SneakLab" width="1086" height="362" @error="assetFailed = true">
    <template v-else>
      <svg aria-hidden="true" class="workspace-wordmark-filter" width="0" height="0">
        <defs>
          <filter :id="inkId" color-interpolation-filters="sRGB">
            <!-- Convert the light lettering to ink while retaining the orange artwork. -->
            <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 .094  0 0 0 0 .09  0 0 0 0 .09  0 0 2 0 -.42" result="neutral" />
            <feComposite in="neutral" in2="SourceAlpha" operator="in" result="ink" />
            <feComposite in="ink" in2="SourceGraphic" operator="over" />
          </filter>
        </defs>
      </svg>
      <img class="workspace-wordmark" src="/images/sneaklab-logo.webp" alt="SneakLab" width="1086" height="362"
        :style="{ filter: `url(#${inkId})` }">
    </template>
    <span class="workspace-brand-designation">{{ $t('workspace.brandDesignation') }}</span>
  </div>
</template>
