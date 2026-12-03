<script setup lang="ts">
defineProps<{ compact?: boolean }>()

const lightLogo = useRuntimeConfig().public.lightLogoUrl
const assetFailed = ref(false)
const inkId = useId()
</script>

<template>
  <NuxtLink to="/admin" class="workspace-brand" :class="{ 'workspace-brand-compact': compact }"
    :aria-label="$t('workspace.brandHome')" :title="compact ? 'SneakLab' : undefined">
    <span v-if="compact" class="workspace-monogram" aria-hidden="true">SL</span>
    <template v-else>
      <img v-if="lightLogo && !assetFailed" :src="lightLogo" class="workspace-wordmark"
        alt="" width="1086" height="362" @error="assetFailed = true">
      <template v-else>
        <svg aria-hidden="true" class="workspace-wordmark-filter" width="0" height="0">
          <defs>
            <filter :id="inkId" color-interpolation-filters="sRGB">
              <!-- Convert the light lettering to ink while retaining the orange artwork. -->
              <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 .059  0 0 0 0 .09  0 0 0 0 .165  0 0 2 0 -.42" result="neutral" />
              <feComposite in="neutral" in2="SourceAlpha" operator="in" result="ink" />
              <feComposite in="ink" in2="SourceGraphic" operator="over" />
            </filter>
          </defs>
        </svg>
        <img class="workspace-wordmark" src="/images/sneaklab-logo.webp" alt="" width="1086" height="362"
          :style="{ filter: `url(#${inkId})` }">
      </template>
      <span class="workspace-brand-designation">{{ $t('workspace.brandDesignation') }}</span>
    </template>
  </NuxtLink>
</template>
