<script setup lang="ts">
import type { gsap } from 'gsap'

const props=defineProps<{second:boolean;label:string;firstLabel:string;secondLabel:string}>()
const emit=defineEmits<{change:[second:boolean]}>()
const root=useTemplateRef<HTMLElement>('root')
const marker=useTemplateRef<HTMLElement>('marker')
const {$gsap}=useNuxtApp()
let context:gsap.Context|undefined
let slide:gsap.core.Tween|undefined

onMounted(()=>{if(root.value && $gsap) context=$gsap.context(()=>{},root.value)})
watch(()=>props.second,second=>{
  if(!context||!marker.value||!window.matchMedia('(prefers-reduced-motion:no-preference)').matches)return
  const element=marker.value
  const lastX=slide?.isActive() ? Number($gsap.getProperty(element,'x')) : 0
  slide?.kill()
  context.add(()=>{
    slide=$gsap.fromTo(element,{x:lastX+(second?-34:34)},{x:0,duration:.18,ease:'power2.out',clearProps:'transform'})
  })
},{flush:'post'})
onUnmounted(()=>context?.revert())
</script>

<template>
  <div ref="root" class="workspace-segments" role="group" :aria-label="label" :data-second="second">
    <span ref="marker" class="workspace-segments-marker" aria-hidden="true" />
    <button type="button" :aria-label="firstLabel" :aria-pressed="!second" @click="emit('change',false)"><Icon name="ph:list-bullets" aria-hidden="true" /></button>
    <button type="button" :aria-label="secondLabel" :aria-pressed="second" @click="emit('change',true)"><Icon name="ph:squares-four" aria-hidden="true" /></button>
  </div>
</template>
