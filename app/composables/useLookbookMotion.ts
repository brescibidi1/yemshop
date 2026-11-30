import type { Ref } from 'vue'
import type { gsap } from 'gsap'

export function useLookbookMotion(root: Readonly<Ref<HTMLElement | null>>) {
  const { $gsap, $scrollTrigger } = useNuxtApp()
  let context: gsap.Context | undefined
  let media: gsap.MatchMedia | undefined

  onMounted(() => {
    const element = root.value
    if (!element) return
    context = $gsap.context(() => {
      media = $gsap.matchMedia(element)
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const hero = element.querySelector('[data-hero]')
        if (hero) {
          $gsap.timeline({ defaults: { ease: 'power4.out' } })
            .fromTo('[data-intro-word]', { yPercent: 100 }, { yPercent: 0, duration: 0.96, stagger: 0.06 })
            .fromTo('[data-intro-image]', { clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)', duration: 0.86 }, 0.08)
            .fromTo('[data-intro-copy]', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.65 }, 0.32)

          $gsap.to('[data-hero-photo]', {
            yPercent: 10,
            ease: 'none',
            scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.55 },
          })
        }

        element.querySelectorAll<HTMLElement>('[data-piece]').forEach((piece) => {
          const body = piece.querySelector('[data-piece-body]')
          const photo = piece.querySelector('[data-piece-visual]')
          const drift = Number(piece.dataset.drift)
          if (!body || !photo) return
          $gsap.fromTo(body, { opacity: 0, y: 34 }, {
            opacity: 1, y: 0, duration: 0.68, ease: 'power4.out',
            scrollTrigger: { trigger: piece, start: 'top 88%', once: true },
          })
          const travel = () => drift / (window.innerWidth >= 900 ? 6 : 14)
          $gsap.fromTo(photo, { yPercent: travel }, {
            yPercent: () => -travel(),
            ease: 'none',
            scrollTrigger: { trigger: piece, start: 'top bottom', end: 'bottom top', scrub: 0.5, invalidateOnRefresh: true },
          })
        })
      })

      // Keep native pointer handlers and their prebuilt tweens in the same media context.
      media.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
        const listeners = new AbortController()
        const options = { signal: listeners.signal }

        element.querySelectorAll<HTMLElement>('[data-piece]').forEach((piece) => {
          const detail = piece.querySelector('[data-piece-detail]')
          const reticle = piece.querySelector('[data-reticle]')
          const ticker = piece.querySelector('[data-piece-ticker]')
          const track = piece.querySelector('[data-ticker-track]')
          const frame = piece.querySelector<HTMLElement>('[data-piece-media]')
          const magnet = piece.querySelector<HTMLElement>('[data-magnet]')
          const buy = piece.querySelector<HTMLElement>('[data-buy]')
          const flash = piece.querySelector('[data-buy-flash]')
          if (!detail || !reticle || !ticker || !track || !frame || !magnet || !buy || !flash) return

          const swap = $gsap.quickSetter(detail, 'opacity')
          const hover = $gsap.timeline({ paused: true })
            .fromTo(reticle, { autoAlpha: 0, scale: 1.1 }, { autoAlpha: 1, scale: 1, duration: 0.23, ease: 'power4.out' }, 0)
            .fromTo(ticker, { autoAlpha: 0, yPercent: 105 }, { autoAlpha: 1, yPercent: 0, duration: 0.26, ease: 'power4.out' }, 0)
          const tickerLoop = $gsap.fromTo(track, { xPercent: 0 }, { xPercent: -50, duration: 5, ease: 'none', repeat: -1, paused: true })
          const x = $gsap.quickTo(buy, 'x', { duration: 0.23, ease: 'power4.out' })
          const y = $gsap.quickTo(buy, 'y', { duration: 0.23, ease: 'power4.out' })
          const clickFlash = $gsap.fromTo(flash, { opacity: 1 }, { opacity: 0, paused: true, immediateRender: false, duration: 0.38, ease: 'power4.out' })
          let hovering = false
          let focused = false
          const showDetail = () => {
            if (hovering || focused) {
              swap(1)
              hover.play()
              tickerLoop.play()
            } else {
              swap(0)
              hover.reverse()
              tickerLoop.pause(0)
            }
          }

          frame.addEventListener('pointerenter', () => { hovering = true; showDetail() }, options)
          frame.addEventListener('pointerleave', () => { hovering = false; showDetail() }, options)
          piece.addEventListener('focusin', () => { focused = true; showDetail() }, options)
          piece.addEventListener('focusout', (event) => {
            focused = event.relatedTarget instanceof Node && piece.contains(event.relatedTarget)
            showDetail()
          }, options)
          magnet.addEventListener('pointermove', (event) => {
            const bounds = magnet.getBoundingClientRect()
            x((event.clientX - bounds.left - bounds.width / 2) * 0.22)
            y((event.clientY - bounds.top - bounds.height / 2) * 0.25)
          }, options)
          magnet.addEventListener('pointerleave', () => { x(0); y(0) }, options)
          piece.querySelector('form')?.addEventListener('submit', () => clickFlash.restart(), options)
          listeners.signal.addEventListener('abort', () => detail.removeAttribute('style'), { once: true })
        })
        return () => listeners.abort()
      })
      void document.fonts.ready.then(() => {
        if (element.isConnected) $scrollTrigger.refresh()
      })
    }, element)
  })

  onUnmounted(() => {
    media?.revert()
    context?.revert()
  })

}
