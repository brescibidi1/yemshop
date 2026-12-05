<script setup lang="ts">
const value = defineModel<string>({ required:true })
const props = defineProps<{ label:string; name:string; type?:string; autocomplete?:string; icon:string; error?:string; readonly?:boolean; hintId?:string; maxlength?:number }>()
const { t } = useI18n()
const input = useTemplateRef<HTMLInputElement>('input')
const show = ref(false)
const id = useId()
const description = computed(() => [props.error ? id + '-error' : '', props.hintId].filter(Boolean).join(' ') || undefined)
const visibilityIcon = computed(() => show.value ? 'solar:eye-closed-linear' : 'solar:eye-linear')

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
    <div class="access-field-head">
      <label :for="id">{{ label }}</label>
      <slot name="label-action" />
    </div>
    <div class="access-control" :data-filled="!!value || undefined">
      <Icon :name="icon" mode="svg" aria-hidden="true" />
      <input :id="id" ref="input" v-model="value" :name="name" :type="show ? 'text' : type ?? 'text'"
        :autocomplete="autocomplete" :inputmode="type === 'email' ? 'email' : undefined"
        :autocapitalize="type === 'email' || type === 'password' ? 'none' : 'words'"
        :spellcheck="type === 'email' || type === 'password' ? false : undefined"
        :readonly="readonly" :maxlength="maxlength ?? (type === 'email' ? 254 : 256)"
        :aria-invalid="!!error || undefined" :aria-describedby="description" required>
      <button v-if="type === 'password'" type="button" class="visibility" :aria-label="t(show ? 'admin.hide' : 'admin.show')" :aria-pressed="show" @mousedown.prevent @click="toggle">
        <Icon :name="visibilityIcon" mode="svg" aria-hidden="true" />
      </button>
    </div>
    <p v-if="error" :id="id + '-error'" class="access-field-error">{{ error }}</p>
    <slot name="hint" />
  </div>
</template>

<style scoped>
.access-field { display:grid; gap:5px; }
.access-field-head { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0 8px; }
.access-field-head:has(a) { margin-block:-10px -5px; }
.access-field label { color:var(--access-ink); font-size:var(--access-text-label); font-weight:750; }
.access-control { display:flex; align-items:center; gap:10px; min-height:48px; padding-inline:12px 2px; border:1px solid var(--access-line); border-radius:var(--access-radius); background:var(--access-well); transition:border-color var(--access-motion-fast) ease, background-color var(--access-motion-fast) ease; }
.access-control[data-filled] { background:var(--access-paper); }
.access-control:hover:not(:focus-within) { border-color:#a1adbb; }
.access-control:focus-within { outline:2px solid var(--access-focus); outline-offset:-1px; border-color:var(--access-focus); background:var(--access-paper); }
.access-control:has(input[aria-invalid=true]) { border-color:var(--access-error); }
.access-control > .iconify { flex:none; font-size:19px; color:var(--access-quiet); }
.access-control input { min-width:0; flex:1; background:transparent; line-height:1.35; min-height:46px; font-size:var(--access-text-body); scroll-margin-block:calc(78px + env(safe-area-inset-top)) 18px; }
.access-control input:focus-visible { outline:0; }
.access-control input:autofill {
  box-shadow:inset 0 0 0 4rem var(--access-well);
  caret-color:var(--access-ink);
  color:var(--access-ink);
}
.access-control input:-webkit-autofill {
  -webkit-box-shadow:inset 0 0 0 4rem var(--access-well);
  -webkit-text-fill-color:var(--access-ink);
  caret-color:var(--access-ink);
}
.access-control:has(input:is(:autofill, :-webkit-autofill)):not(:focus-within) { background:var(--access-well); }
.access-control:focus-within input:is(:autofill, :-webkit-autofill) { box-shadow:inset 0 0 0 4rem var(--access-paper); }
.access-control:has(input[readonly]) { background:var(--access-well); }
.access-control input::-ms-reveal { display:none; }
.access-control input[readonly] { color:var(--access-quiet); }
.visibility { flex:none; display:grid; place-items:center; height:var(--access-touch); width:var(--access-touch); font-size:18px; color:var(--access-quiet); border-radius:8px; }
.visibility:hover { color:var(--access-ink); background:#e9edf3; }
.visibility:focus-visible { outline-offset:-4px; }
.access-field-error { color:var(--access-error); font-size:.77rem; }
@media(max-width:740px) { .access-control input { font-size:1rem; } }
@media(prefers-reduced-motion:reduce) { .access-control { transition:none; } }
</style>
