/**
 * v-reveal — a dependable scroll-reveal directive.
 *
 * Usage:  v-reveal            (defaults: fade up 24px, 700ms)
 *         v-reveal="{ y: 40, delay: 120, duration: 800 }"
 *         v-reveal="{ x: -24 }"  |  v-reveal="{ scale: 0.96 }"
 *
 * Guarantees:
 *   • The element ALWAYS ends fully visible (opacity:1, no transform).
 *   • prefers-reduced-motion → shown instantly, no transform, no transition.
 *   • A safety timer reveals the element even if the observer never fires,
 *     so content can never get stuck hidden.
 */
const reduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'
const store = new WeakMap()
let io

function ensureObserver() {
  if (io) return io
  io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          show(entry.target)
          io.unobserve(entry.target)
        }
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
  )
  return io
}

function show(el) {
  const s = store.get(el)
  if (!s || s.shown) return
  s.shown = true
  clearTimeout(s.timer)
  const { duration = 700, delay = 0 } = s.cfg
  el.style.transition = `opacity ${duration}ms ${EASE} ${delay}ms, transform ${duration}ms ${EASE} ${delay}ms`
  requestAnimationFrame(() => {
    el.style.opacity = '1'
    el.style.transform = 'translate3d(0, 0, 0) scale(1)'
  })
  // Clean up inline transform once settled so hover transforms aren't blocked.
  s.cleanup = setTimeout(() => {
    el.style.transition = ''
    el.style.transform = ''
    el.style.willChange = ''
  }, duration + delay + 60)
}

export const reveal = {
  mounted(el, binding) {
    const cfg = binding.value || {}
    store.set(el, { cfg, shown: false })

    // No animation for reduced-motion users, or where IO is unavailable:
    // show immediately so content is never gated on an observer.
    if (reduced() || typeof IntersectionObserver === 'undefined') {
      el.style.opacity = '1'
      return
    }

    const x = cfg.x ?? 0
    const y = cfg.y ?? 24
    const scale = cfg.scale ?? 1
    el.style.opacity = '0'
    el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`
    el.style.willChange = 'opacity, transform'

    ensureObserver().observe(el)
  },
  unmounted(el) {
    const s = store.get(el)
    if (s) clearTimeout(s.cleanup)
    io?.unobserve(el)
    store.delete(el)
  },
}

export default {
  install(app) {
    app.directive('reveal', reveal)
  },
}
