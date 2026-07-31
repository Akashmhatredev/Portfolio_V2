import { onMounted, onBeforeUnmount, shallowRef } from 'vue'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// Boots Lenis smooth scroll and drives it from GSAP's ticker so
// ScrollTrigger and Lenis stay in perfect sync. Respects reduced-motion.
export function useLenis({ reduced } = {}) {
  const lenis = shallowRef(null)

  const scrollTo = (target, opts = {}) => {
    if (lenis.value) lenis.value.scrollTo(target, { offset: -10, duration: 1.1, ...opts })
    else if (typeof target === 'string') {
      document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  onMounted(() => {
    // Reduced motion → keep native scrolling, skip the smoothing rig entirely.
    if (reduced?.value) return

    const instance = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.6,
    })
    lenis.value = instance

    instance.on('scroll', ScrollTrigger.update)

    const raf = (time) => instance.raf(time * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)
    instance._gsapRaf = raf

    // Dev-only handle. Programmatic `window.scrollTo` fights the smoothing rig,
    // so tooling needs the instance itself to place the page deterministically.
    if (import.meta.env?.DEV) window.__lenis = instance
  })

  onBeforeUnmount(() => {
    if (lenis.value?._gsapRaf) gsap.ticker.remove(lenis.value._gsapRaf)
    lenis.value?.destroy()
    lenis.value = null
  })

  return { lenis, scrollTo }
}
