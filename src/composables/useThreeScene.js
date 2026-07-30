import { onMounted, onBeforeUnmount, shallowRef } from 'vue'
import * as THREE from 'three'

/**
 * Shared Three.js lifecycle rig used by every scene on the site.
 *
 * A scene module is a factory `(THREE) => sceneApi` where sceneApi implements:
 *   init(ctx)   — build objects (ctx: {scene, camera, renderer, THREE, size, mouse})
 *   update(ctx) — per-frame (ctx also has elapsed, delta, mouse, size, reduced)
 *   resize(ctx) — on container resize
 *   dispose()   — free GPU resources
 *
 * The rig guarantees:
 *   • DPR capped at 2 for fill-rate safety
 *   • RAF paused when the canvas leaves the viewport (IntersectionObserver)
 *   • RAF paused when the tab is hidden
 *   • Reduced-motion → one static frame, no loop
 *   • Full GPU teardown on unmount
 */
export function useThreeScene(containerRef, sceneFactory, { reduced, cameraZ = 6, fov = 55 } = {}) {
  let renderer, camera, scene, sceneApi, clock
  // Exposed so components can drive interactive scenes (e.g. hero blast).
  const api = shallowRef(null)
  let rafId = null
  let visible = true
  let running = false
  let ro, io
  let elapsed = 0
  let delta = 0
  const size = { w: 1, h: 1, dpr: 1 }
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 } // tx/ty = smoothed target

  const isReduced = () => !!reduced?.value

  const ctx = () => ({
    scene,
    camera,
    renderer,
    THREE,
    size,
    mouse,
    reduced: isReduced(),
    elapsed,
    delta,
  })

  const renderFrame = () => {
    if (!renderer) return
    // Advance the clock exactly once per frame (getDelta is destructive).
    delta = clock ? clock.getDelta() : 0
    elapsed += delta
    // Smooth the pointer for buttery parallax.
    mouse.x += (mouse.tx - mouse.x) * 0.06
    mouse.y += (mouse.ty - mouse.y) * 0.06
    sceneApi?.update?.(ctx())
    renderer.render(scene, camera)
  }

  const loop = () => {
    if (!running) return
    renderFrame()
    rafId = requestAnimationFrame(loop)
  }

  const start = () => {
    if (running || isReduced() || !renderer) return
    running = true
    clock?.start()
    rafId = requestAnimationFrame(loop)
  }
  const stop = () => {
    running = false
    if (rafId) cancelAnimationFrame(rafId)
    rafId = null
    clock?.stop()
  }

  const setSize = () => {
    const el = containerRef.value
    if (!el || !renderer) return
    const w = el.clientWidth || 1
    const h = el.clientHeight || 1
    size.w = w
    size.h = h
    size.dpr = Math.min(window.devicePixelRatio || 1, 2)
    renderer.setPixelRatio(size.dpr)
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    sceneApi?.resize?.(ctx())
    if (!running) renderFrame() // keep static/reduced frames correct
  }

  const onPointerMove = (e) => {
    const el = containerRef.value
    if (!el) return
    const r = el.getBoundingClientRect()
    // -1..1 relative to element center
    mouse.tx = ((e.clientX - r.left) / r.width) * 2 - 1
    mouse.ty = -(((e.clientY - r.top) / r.height) * 2 - 1)
  }

  const onVisibility = () => {
    if (document.hidden) stop()
    else if (visible) start()
  }

  onMounted(() => {
    const el = containerRef.value
    if (!el) return

    scene = new THREE.Scene()
    camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100)
    camera.position.set(0, 0, cameraZ)

    // No WebGL (old hardware, blocklisted driver, headless) → leave the
    // container empty rather than throwing; every scene is decorative.
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      })
    } catch {
      renderer = null
      return
    }
    renderer.setClearColor(0x000000, 0)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    el.appendChild(renderer.domElement)
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.display = 'block'

    clock = new THREE.Clock(false)
    sceneApi = sceneFactory(THREE)
    api.value = sceneApi

    // Build objects first (sets base camera), then size the renderer — so a
    // scene's responsive resize() gets the final say on camera distance.
    sceneApi.init?.(ctx())
    setSize()
    renderFrame() // paint an initial frame immediately

    // Resize handling
    ro = new ResizeObserver(setSize)
    ro.observe(el)

    // Pause when scrolled out of view
    io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible && !document.hidden) start()
        else stop()
      },
      { threshold: 0.02 }
    )
    io.observe(el)

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
  })

  onBeforeUnmount(() => {
    stop()
    ro?.disconnect()
    io?.disconnect()
    window.removeEventListener('pointermove', onPointerMove)
    document.removeEventListener('visibilitychange', onVisibility)
    sceneApi?.dispose?.()
    if (renderer) {
      renderer.dispose()
      renderer.domElement?.remove()
    }
    // Deep-dispose any lingering geometries/materials.
    scene?.traverse((obj) => {
      obj.geometry?.dispose?.()
      const m = obj.material
      if (Array.isArray(m)) m.forEach((x) => x.dispose?.())
      else m?.dispose?.()
    })
    renderer = camera = scene = sceneApi = clock = null
    api.value = null
  })

  return { start, stop, api, getElapsed: () => elapsed }
}
