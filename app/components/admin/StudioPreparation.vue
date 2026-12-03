<script setup lang="ts">
import { studioSections, type StudioSection } from '~~/shared/product-studio'
defineProps<{
  state: string
  archived: boolean
  missing: { key: string; section: StudioSection }[]
  optional: { section: StudioSection; value: string }[]
}>()
const emit = defineEmits<{ jump: [section: StudioSection] }>()
const { t } = useI18n()
const number = (section: StudioSection) => String(studioSections.indexOf(section) + 1).padStart(2,'0')
</script>

<template>
  <section class="studio-preparation" :data-state="state">
    <h2>{{ t('studio.shell.preparation') }}</h2>
    <div class="studio-preparation-status" role="status">
      <Icon :name="['saved','published'].includes(state) ? 'ph:check-circle' : state === 'local' ? 'ph:floppy-disk' : 'ph:info'" aria-hidden="true" />
      <div>
        <strong>{{ t('studio.shell.readiness.' + state) }}</strong>
        <p v-if="missing.length && !archived">{{ t('studio.shell.missingCount',missing.length) }}</p>
      </div>
    </div>
    <ul v-if="missing.length && !archived" class="studio-requirements">
      <li v-for="condition in missing" :key="condition.key">
        <button type="button" @click="emit('jump',condition.section)"><span class="studio-condition-number" aria-hidden="true">{{ number(condition.section) }}</span>
          <span>{{ t('studio.shell.requirements.' + condition.key) }}</span>
          <Icon name="ph:caret-right" aria-hidden="true" /></button>
      </li>
    </ul>
    <AdminStudioDisclosure class="studio-optional" :label="t('studio.shell.optional')">
      <ul>
        <li v-for="item in optional" :key="item.section"><button type="button" @click="emit('jump',item.section)">{{ t('studio.sections.' + item.section) }}</button><span>{{ t('studio.states.' + item.value) }}</span></li>
      </ul>
    </AdminStudioDisclosure>
  </section>
</template>
