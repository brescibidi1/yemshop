<script setup lang="ts">
const value = defineModel<string>({ required:true })
const props = defineProps<{ label:string; name:string; type?:string; autocomplete?:string; icon:string; error?:string; readonly?:boolean }>()
const { t } = useI18n()
const input = useTemplateRef<HTMLInputElement>('input')
const show = ref(false)
const id = useId()

async function toggle(event: MouseEvent) {
  const field = input.value
  const start = field?.selectionStart ?? null
  const end = field?.selectionEnd ?? null
  show.value = !show.value
  await nextTick()
  if (start !== null && end !== null) field?.setSelectionRange(start,end)
  if (event.detail) field?.focus({preventScroll:true})
}
</script>

<template>
  <div class="access-field">
    <label :for="id">{{ label }}</label>
    <div class="access-control">
      <Icon :name="icon" aria-hidden="true" />
      <input :id="id" ref="input" v-model="value" :name="name" :type="show ? 'text' : type ?? 'text'" :autocomplete="autocomplete" :readonly="readonly" :maxlength="props.type === 'email' ? 254 : 256" :aria-invalid="!!error || undefined" :aria-describedby="error ? id + '-error' : undefined" required>
      <button v-if="type === 'password'" type="button" class="visibility" :aria-label="t(show ? 'admin.hide' : 'admin.show')" :aria-pressed="show" @mousedown.prevent @click="toggle">
        <Icon :name="show ? 'ph:eye-slash' : 'ph:eye'" aria-hidden="true" />
      </button>
    </div>
    <p v-if="error" :id="id + '-error'" class="access-field-error">{{ error }}</p>
  </div>
</template>

<style scoped>
.access-field { display:grid; gap:.25rem; }
.access-field label { font-size:.82rem; font-weight:750; }
.access-control { display:flex; align-items:center; gap:.55rem; min-height:46px; padding-inline:.72rem .15rem; border:1px solid var(--street-border); border-radius:.56rem; background:var(--street-surface-subtle); transition:border-color .16s ease; }
.access-control:focus-within { outline:1px solid var(--street-focus); outline-offset:-1px; border-color:var(--street-focus); }
.access-control:has(input[aria-invalid=true]) { border-color:var(--street-error); }
.access-control > .iconify { flex:none; font-size:1.125rem; color:var(--street-text-muted); }
.access-control input { min-width:0; flex:1; background:transparent; line-height:1.35; min-height:44px; font-size:.875rem; scroll-margin-top:5rem; }
.access-control input:focus-visible { outline:0; }
.access-control input:autofill {
  box-shadow:inset 0 0 0 4rem var(--street-surface-subtle);
  caret-color:var(--street-text);
  color:var(--street-text);
}
.access-control input:-webkit-autofill {
  -webkit-box-shadow:inset 0 0 0 4rem var(--street-surface-subtle);
  -webkit-text-fill-color:var(--street-text);
  caret-color:var(--street-text);
}
.access-control:has(input[readonly]) { background:var(--street-surface-subtle); }
.access-control input::-ms-reveal { display:none; }
.access-control input[readonly] { color:var(--street-text-muted); }
.visibility { flex:none; display:grid; place-items:center; height:44px; width:44px; font-size:1.125rem; color:var(--street-text-muted); border-radius:.45rem; }
.visibility:hover { color:var(--street-text); background:var(--street-surface-subtle); }
.access-field-error { color:var(--street-error); font-size:.76rem; }
@media(max-width:800px) { .access-control input { font-size:1rem; } }
@media(prefers-reduced-motion:reduce) { .access-control { transition:none; } }
</style>
