<script setup lang="ts">
import type { StudioSection } from '~~/shared/product-studio'
defineProps<{ state: string; missing: { key: string; section: StudioSection }[] }>()
const emit = defineEmits<{ jump: [section: StudioSection] }>()
const { t } = useI18n()
</script>

<template>
  <section class="studio-panel studio-preparation" :data-state="state">
    <h2>{{ t('studio.native.publication') }}</h2>
    <div class="studio-preparation-status" role="status">
      <Icon :name="state === 'saved' || state === 'published' ? 'solar:check-circle-bold-duotone' : ['failed','mediaFailed'].includes(state) ? 'solar:danger-circle-bold-duotone' : 'solar:info-circle-linear'" aria-hidden="true" />
      <p>{{ t('studio.native.readiness.' + state) }}</p>
    </div>
    <ul v-if="state === 'mediaFailed'" class="studio-requirements">
      <li><button type="button" @click="emit('jump', 'photo')">{{ t('studio.shell.openPhotos') }}<Icon name="solar:alt-arrow-right-linear" aria-hidden="true" /></button></li>
    </ul>
    <ul v-if="missing.length && state !== 'archived'" class="studio-requirements">
      <li v-for="condition in missing" :key="condition.key">
        <button type="button" @click="emit('jump', condition.section)">
          <span>{{ t('studio.shell.requirements.' + condition.key) }}</span>
          <Icon name="solar:alt-arrow-right-linear" aria-hidden="true" />
        </button>
      </li>
    </ul>
  </section>
</template>
