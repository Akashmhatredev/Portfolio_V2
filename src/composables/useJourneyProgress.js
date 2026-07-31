import { onMounted, onBeforeUnmount } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { STAGES, STAGE_COUNT } from '@/three/journey/stages'

gsap.registerPlugin(ScrollTrigger)

/**
 * Maps page scroll onto the journey's continuous station coordinate.
 *
 * The map is anchored to the *real* section elements rather than to a fraction
 * of total page height: station `i` is reached exactly when section `i` is
 * centred in the viewport. Sections can therefore change length — copy edits,
 * an accordion opening, a different breakpoint — and the 3D beats stay locked
 * to the content they belong to.
 *
 * `stageT` is a float in 0 .. STAGE_COUNT-1. Between two anchors it interpolates
 * linearly, which the scene then eases; that split keeps this layer purely
 * about measurement and leaves all motion feel in the scene.
 *
 * Runs off the GSAP ticker, the same clock Lenis and ScrollTrigger use, so the
 * character can never lag a frame behind the copy beside it.
 */
export function useJourneyProgress({ onProgress, onPreload } = {}) {
  let anchors = []
  let tailAnchor = 0
  let triggers = []
  let tick = null
  let ro = null
  let last = -1

  /** Document-space Y of each section's centre. */
  const measure = () => {
    const sy = window.scrollY || window.pageYOffset || 0
    const raw = STAGES.map((s) => {
      const el = document.querySelector(s.sel)
      if (!el) return null
      const r = el.getBoundingClientRect()
      return r.top + sy + r.height / 2
    })

    // A missing section must not break the map — interpolate across the gap so
    // the path still advances smoothly through it.
    const known = raw.map((v, i) => (v == null ? null : { v, i })).filter(Boolean)
    if (!known.length) {
      anchors = []
      return
    }
    anchors = raw.map((v, i) => {
      if (v != null) return v
      const before = known.filter((k) => k.i < i).pop()
      const after = known.find((k) => k.i > i)
      if (before && after) {
        const f = (i - before.i) / (after.i - before.i)
        return before.v + (after.v - before.v) * f
      }
      return (before || after).v
    })

    // Guarantee strict monotonicity; a non-increasing anchor would divide by 0.
    for (let i = 1; i < anchors.length; i++) {
      if (anchors[i] <= anchors[i - 1]) anchors[i] = anchors[i - 1] + 1
    }

    // A virtual tail anchor over the footer. It buys the last station half a
    // station of extra travel, which is what the final section's props need in
    // order to finish attaching before the page runs out of scroll.
    const lastI = anchors.length - 1
    const gap = lastI > 0 ? anchors[lastI] - anchors[lastI - 1] : window.innerHeight
    const docEnd = document.documentElement.scrollHeight - window.innerHeight / 2
    tailAnchor = Math.max(
      anchors[lastI] + 1,
      Math.min(anchors[lastI] + gap * 0.6, docEnd)
    )
  }

  const compute = () => {
    if (!anchors.length) return 0
    const y = (window.scrollY || window.pageYOffset || 0) + window.innerHeight / 2
    if (y <= anchors[0]) return 0
    const lastI = STAGE_COUNT - 1
    if (y >= anchors[lastI]) {
      // Into the footer: creep the last half-station so the finale completes.
      const over = (y - anchors[lastI]) / (tailAnchor - anchors[lastI])
      return lastI + 0.5 * Math.max(0, Math.min(1, over))
    }
    for (let i = 0; i < lastI; i++) {
      if (y < anchors[i + 1]) {
        return i + (y - anchors[i]) / (anchors[i + 1] - anchors[i])
      }
    }
    return lastI
  }

  onMounted(() => {
    measure()

    if (import.meta.env?.DEV) {
      window.__journeyAnchors = () => ({ anchors: anchors.slice(), tail: tailAnchor })
    }

    tick = () => {
      const t = compute()
      // Sub-thousandth changes are below the scene's damping resolution.
      if (Math.abs(t - last) > 0.0004) {
        last = t
        onProgress?.(t)
      }
    }
    gsap.ticker.add(tick)
    tick()

    // Re-measure whenever layout can have changed. ScrollTrigger already fires
    // refresh on resize, font load and image decode.
    ScrollTrigger.addEventListener('refresh', measure)
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure)
      ro.observe(document.body)
    }

    // Warm each station's set and props a little before the reader arrives, in
    // both directions, so nothing is ever built in the frame it becomes visible.
    if (onPreload) {
      triggers = STAGES.map((s, i) =>
        ScrollTrigger.create({
          trigger: s.sel,
          start: 'top bottom+=90%',
          end: 'bottom top-=90%',
          onEnter: () => onPreload(i),
          onEnterBack: () => onPreload(i),
        })
      ).filter(Boolean)
    }
  })

  onBeforeUnmount(() => {
    if (tick) gsap.ticker.remove(tick)
    ScrollTrigger.removeEventListener('refresh', measure)
    ro?.disconnect()
    triggers.forEach((t) => t.kill())
    triggers = []
  })

  return { measure }
}
