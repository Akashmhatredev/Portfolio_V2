import * as THREE from 'three'

// Cache glow textures by color so we never rebuild the same sprite.
const glowCache = new Map()

/** Radial-gradient sprite texture used for soft node glows and particles. */
export function makeGlowTexture(color = '#FF4B2F', size = 128) {
  if (glowCache.has(color)) return glowCache.get(color)
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, color)
  g.addColorStop(0.25, hexToRgba(color, 0.6))
  g.addColorStop(1, hexToRgba(color, 0))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  glowCache.set(color, tex)
  return tex
}

export function hexToRgba(hex, a = 1) {
  const h = hex.replace('#', '')
  const bigint = parseInt(h.length === 3 ? h.replace(/(.)/g, '$1$1') : h, 16)
  const r = (bigint >> 16) & 255
  const g = (bigint >> 8) & 255
  const b = bigint & 255
  return `rgba(${r},${g},${b},${a})`
}

/** A glowing node: a small solid core + a larger additive glow sprite. */
export function makeNode(color, coreSize = 0.14, glowSize = 1.1) {
  const group = new THREE.Group()
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(coreSize, 2),
    new THREE.MeshBasicMaterial({ color })
  )
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeGlowTexture(color),
      color,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  glow.scale.setScalar(glowSize)
  group.add(glow, core)
  group.userData.core = core
  group.userData.glow = glow
  return group
}

/** Additive line between two points, for "energy path" edges. */
export function makeEdge(a, b, color, opacity = 0.28) {
  const geo = new THREE.BufferGeometry().setFromPoints([a, b])
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  return new THREE.Line(geo, mat)
}

/** Recursively dispose a subtree's GPU resources (leaves shared textures alone). */
export function deepDispose(root) {
  root?.traverse?.((obj) => {
    obj.geometry?.dispose?.()
    const m = obj.material
    if (Array.isArray(m)) m.forEach((x) => x?.dispose?.())
    else m?.dispose?.()
  })
}
