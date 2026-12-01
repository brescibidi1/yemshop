import { gsap } from 'gsap'
import { Flip } from 'gsap/Flip'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

export default defineNuxtPlugin(() => {
  gsap.registerPlugin(ScrollTrigger, Flip)

  return { provide: { gsap, scrollTrigger: ScrollTrigger, flip: Flip } }
})
