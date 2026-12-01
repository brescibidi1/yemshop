import type { Ref } from 'vue'
import type { gsap } from 'gsap'
import { heroLayers } from '~/data/sculptural-hero'
import { streetMotion } from '~/data/street-motion'

export function useSculpturalHeroMotion(
  root: Readonly<Ref<HTMLElement | null>>,
  previewReduced: Readonly<Ref<boolean>>,
) {
  const { $gsap, $scrollTrigger } = useNuxtApp()
  const animationAvailable = ref(false)
  let context: gsap.Context | undefined
  let playIntro: (() => void) | undefined

  function setup() {
    context?.revert()
    const element = root.value
    if (!element || previewReduced.value || !$gsap || !$scrollTrigger) return

    context = $gsap.context(() => {
      const media = $gsap.matchMedia(element)
      media.add({
        animate: '(prefers-reduced-motion: no-preference)',
        desktop: '(min-width: 880px)',
        pointer: '(hover: hover) and (pointer: fine)',
      }, ({ conditions }) => {
        if (!conditions?.animate) return
        const wide = conditions.desktop
        const layers = heroLayers.flatMap(({ id, depth, scroll }) => {
          const layer = element.querySelector<HTMLElement>(`[data-sculptural-layer="${id}"]`)
          const offset = layer?.querySelector<HTMLElement>('[data-sculptural-offset]')
          return layer && offset ? [{ layer, offset, depth, scroll }] : []
        })
        const sneaker = element.querySelector<HTMLElement>('[data-sculptural-idle]')
        const shadow = element.querySelector<HTMLElement>('[data-sculptural-shadow]')
        if (!sneaker || !shadow || !layers.length) return

        const events = new AbortController()
        const options = { signal: events.signal }
        const idle = $gsap.timeline({
          defaults: { duration: 3.4, ease: 'sine.inOut' },
          yoyo: true,
          repeat: -1,
          paused: true,
        })
          .to(sneaker, { y: wide ? -11 : -5 }, 0)
          .to(shadow, {
            opacity: wide ? .36 : .46,
            scaleX: wide ? 1.15 : 1.08,
            scaleY: wide ? 1.2 : 1.11,
          }, 0)
        let inView = true
        const intro = $gsap.timeline({
          defaults: { ease: streetMotion.ease.entrance },
          paused: true,
          onStart: () => idle.pause(0),
          onComplete: syncIdle,
        })
        function syncIdle() {
          idle.paused(!inView || document.hidden || intro.progress() < 1)
        }
        const visibility = $scrollTrigger.create({
          trigger: element,
          start: 'top bottom',
          end: 'bottom top',
          onToggle: ({ isActive }) => {
            inView = isActive
            syncIdle()
          },
        })
        inView = visibility.isActive
        document.addEventListener('visibilitychange', syncIdle, options)

        intro
          .fromTo('[data-sculptural-kicker]', { opacity: .8, y: 5 }, { opacity: 1, y: 0, duration: .36 }, .015)
          .fromTo('[data-sculptural-title]', { opacity: .83, y: wide ? 12 : 6 }, { opacity: 1, y: 0, duration: .5, stagger: .052 }, .055)
          .fromTo('[data-sculptural-layer="arch"] [data-sculptural-entry], [data-sculptural-layer="platform"] [data-sculptural-entry]', {
            opacity: .78, y: wide ? 13 : 7,
          }, { opacity: 1, y: 0, duration: .55, stagger: .037 }, 0)
          .fromTo('[data-sculptural-layer="sculpture"] [data-sculptural-entry], [data-sculptural-layer="ring"] [data-sculptural-entry], [data-sculptural-layer="sphere"] [data-sculptural-entry]', {
            opacity: .76, y: wide ? 15 : 6,
          }, { opacity: 1, y: 0, duration: .47, stagger: .041 }, .095)
          .fromTo('[data-sculptural-entry="product"]', { opacity: .81, y: wide ? 22 : 10, scale: .985 }, {
            opacity: 1, y: 0, scale: 1, duration: .65,
          }, wide ? .12 : .09)
          .fromTo('[data-sculptural-copy]', { opacity: .81, y: 6 }, { opacity: 1, y: 0, duration: .38 }, .22)
          .fromTo('[data-sculptural-actions]', { y: 5 }, { y: 0, duration: .4 }, .27)

        if (wide) {
          const departure = $gsap.timeline({
            defaults: { ease: 'none' },
            scrollTrigger: { trigger: element, start: 'top top', end: 'bottom 44%', scrub: .65 },
          })
          layers.forEach(({ layer, scroll }) => {
            departure.to(layer, {
              y: scroll,
              scale: scroll < 0 ? .987 : 1.016,
            }, 0)
          })
        }

        if (wide && conditions.pointer) {
          const depth = layers.map(({ offset, depth }) => ({
            x: $gsap.quickTo(offset, 'x', { duration: .65, ease: 'power3.out' }),
            y: $gsap.quickTo(offset, 'y', { duration: .65, ease: 'power3.out' }),
            depth,
          }))
          element.addEventListener('pointermove', (event) => {
            if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return
            const bounds = element.getBoundingClientRect()
            const x = (event.clientX - bounds.left) / bounds.width - .5
            const y = (event.clientY - bounds.top) / bounds.height - .5
            depth.forEach(layer => {
              layer.x(x * 23 * layer.depth)
              layer.y(y * 17 * layer.depth)
            })
          }, { ...options, passive: true })
          element.addEventListener('pointerleave', () => depth.forEach(({ x, y }) => { x(0); y(0) }), options)
        }

        playIntro = () => intro.restart()
        animationAvailable.value = true
        intro.play()

        return () => {
          events.abort()
          playIntro = undefined
          animationAvailable.value = false
        }
      })
      return () => media.revert()
    }, element)
  }

  onMounted(setup)
  watch(previewReduced, setup, { flush: 'post' })
  onUnmounted(() => context?.revert())

  return { animationAvailable, replay: () => playIntro?.() }
}
