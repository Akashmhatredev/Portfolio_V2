import * as THREE from 'three'

/**
 * Shared toolkit for the scroll-driven journey world.
 *
 * Everything the character, props and environments are built from lives here so
 * the whole world runs on a small, fixed set of GPU resources:
 *   • geometries and materials are cached by key and reused across every set
 *   • canvas label textures are cached by their rendered string
 *   • `clearKit()` releases the lot, so a remount (or HMR) rebuilds clean
 *
 * Palette is lifted straight from tailwind.config.js — the world has to read as
 * the same object as the page, not as a 3D widget bolted onto it.
 */

export const PAL = {
  ground: '#040508',
  surface: '#0B0C0F',
  surface2: '#131415',
  line: '#24262E',
  lineStrong: '#2F323B',
  accent: '#FF4B2F',
  accentSoft: '#FF6B50',
  ink: '#D2D2D2',
  inkBright: '#F7F7F7',
  inkDim: '#8A8C93',
  inkFaint: '#434343',
  // Data-section medallion colours, matched to DataSection.vue.
  bronze: '#C2703D',
  silver: '#AEB9CC',
  gold: '#FFCF6B',
  // Character. Deliberately several stops lighter than the page's surfaces:
  // the figure is read through the sections' own legibility washes, so it has
  // to out-value its surroundings to stay the focal point.
  skin: '#D89B75',
  skinShade: '#B67B57',
  hair: '#1E1C24',
  hoodie: '#3C4252',
  hoodieHi: '#4E5668',
  denim: '#282D38',
  shoe: '#F4F4F4',
}

// ---------------------------------------------------------------------------
// Caches
// ---------------------------------------------------------------------------

const geoCache = new Map()
const matCache = new Map()
const texCache = new Map()

/** Memoised geometry. `build` only runs the first time a key is requested. */
export function geo(key, build) {
  let g = geoCache.get(key)
  if (!g) {
    g = build()
    geoCache.set(key, g)
  }
  return g
}

/** Memoised material. */
export function mat(key, build) {
  let m = matCache.get(key)
  if (!m) {
    m = build()
    matCache.set(key, m)
  }
  return m
}

/** Release every cached GPU resource. Called from the scene's dispose(). */
export function clearKit() {
  geoCache.forEach((g) => g.dispose?.())
  matCache.forEach((m) => m.dispose?.())
  texCache.forEach((t) => t.dispose?.())
  geoCache.clear()
  matCache.clear()
  texCache.clear()
}

// ---------------------------------------------------------------------------
// Geometry shorthands
// ---------------------------------------------------------------------------

export const box = (w, h, d) => geo(`box:${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d))

// Partial spheres/cylinders/rings are used a lot — hoods, visors, dishes,
// portal arcs — so the full parameter lists are exposed and part of the key.
export const sphere = (r, s = 18, t = 14, phiStart = 0, phiLen = Math.PI * 2, thetaStart = 0, thetaLen = Math.PI) =>
  geo(`sph:${r},${s},${t},${phiStart},${phiLen},${thetaStart},${thetaLen}`, () =>
    new THREE.SphereGeometry(r, s, t, phiStart, phiLen, thetaStart, thetaLen)
  )

export const capsule = (r, len, cap = 6, rad = 12) =>
  geo(`cap:${r},${len},${cap},${rad}`, () => new THREE.CapsuleGeometry(r, len, cap, rad))

export const cyl = (rt, rb, h, seg = 16, open = false, thetaStart = 0, thetaLen = Math.PI * 2) =>
  geo(`cyl:${rt},${rb},${h},${seg},${open},${thetaStart},${thetaLen}`, () =>
    new THREE.CylinderGeometry(rt, rb, h, seg, 1, open, thetaStart, thetaLen)
  )

export const torus = (r, tube, seg = 10, rings = 40, arc = Math.PI * 2) =>
  geo(`tor:${r},${tube},${seg},${rings},${arc}`, () =>
    new THREE.TorusGeometry(r, tube, seg, rings, arc)
  )

export const plane = (w, h) => geo(`pln:${w},${h}`, () => new THREE.PlaneGeometry(w, h))

export const ring = (ri, ro, seg = 64, thetaStart = 0, thetaLen = Math.PI * 2) =>
  geo(`rng:${ri},${ro},${seg},${thetaStart},${thetaLen}`, () =>
    new THREE.RingGeometry(ri, ro, seg, 1, thetaStart, thetaLen)
  )

export const icosa = (r, d = 1) => geo(`ico:${r},${d}`, () => new THREE.IcosahedronGeometry(r, d))

export const octa = (r, d = 0) => geo(`oct:${r},${d}`, () => new THREE.OctahedronGeometry(r, d))

// ---------------------------------------------------------------------------
// Material shorthands
// ---------------------------------------------------------------------------

/** Lit surface — the workhorse for character and solid props. */
export function solid(color, { rough = 0.62, metal = 0.12, emissive = null, ei = 1 } = {}) {
  const key = `sol:${color},${rough},${metal},${emissive},${ei}`
  return mat(key, () => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal })
    if (emissive) {
      m.emissive = new THREE.Color(emissive)
      m.emissiveIntensity = ei
    }
    return m
  })
}

/** Unlit additive glow — trims, holograms, energy. Never occludes. */
export function glow(color, opacity = 0.7, side = THREE.FrontSide) {
  return mat(`glw:${color},${opacity},${side}`, () =>
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side,
    })
  )
}

/** Flat translucent fill for holo panels — reads as glass, not light. */
export function filmy(color, opacity = 0.14) {
  return mat(`flm:${color},${opacity}`, () =>
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  )
}

export function stroke(color, opacity = 0.5) {
  return mat(`str:${color},${opacity}`, () =>
    new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
  )
}

// ---------------------------------------------------------------------------
// Sprites & textures
// ---------------------------------------------------------------------------

function tex(key, build) {
  let t = texCache.get(key)
  if (!t) {
    t = build()
    t.colorSpace = THREE.SRGBColorSpace
    texCache.set(key, t)
  }
  return t
}

/**
 * Blueprint grid baked to a texture, with a soft falloff toward the edges.
 *
 * Drawn once into a canvas rather than assembled from line meshes — a 12×16
 * grid as geometry is ~30 draw calls per wall, and there are three walls.
 */
export function gridTexture(cols = 12, rows = 16, color = '#AEB9CC', size = 512) {
  return tex(`grid:${cols},${rows},${color},${size}`, () => {
    const c = document.createElement('canvas')
    c.width = c.height = size
    const ctx = c.getContext('2d')

    ctx.strokeStyle = rgba(color, 0.5)
    ctx.lineWidth = 1
    for (let i = 0; i <= cols; i++) {
      const x = Math.round((i / cols) * (size - 1)) + 0.5
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, size)
      ctx.stroke()
    }
    for (let i = 0; i <= rows; i++) {
      const y = Math.round((i / rows) * (size - 1)) + 0.5
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(size, y)
      ctx.stroke()
    }

    // Every fourth line heavier, so the grid reads as drafting paper.
    ctx.strokeStyle = rgba(color, 0.9)
    ctx.lineWidth = 2
    for (let i = 0; i <= cols; i += 4) {
      const x = Math.round((i / cols) * (size - 1)) + 0.5
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, size)
      ctx.stroke()
    }
    for (let i = 0; i <= rows; i += 4) {
      const y = Math.round((i / rows) * (size - 1)) + 0.5
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(size, y)
      ctx.stroke()
    }

    // Vignette the sheet so it dissolves instead of ending on a hard edge.
    const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.12, size / 2, size / 2, size * 0.62)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(1, 'rgba(0,0,0,1)')
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)

    const t = new THREE.CanvasTexture(c)
    t.anisotropy = 4
    return t
  })
}

/** Soft radial falloff, used for glows, contact shadows and particles. */
export function softDot(color = '#FFFFFF', falloff = 0.32) {
  return tex(`dot:${color},${falloff}`, () => {
    const size = 128
    const c = document.createElement('canvas')
    c.width = c.height = size
    const ctx = c.getContext('2d')
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    g.addColorStop(0, color)
    g.addColorStop(falloff, rgba(color, 0.45))
    g.addColorStop(1, rgba(color, 0))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
    return new THREE.CanvasTexture(c)
  })
}

export function rgba(hex, a = 1) {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, '$1$1') : h, 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

const MONO = '"Martian Mono Variable", "Martian Mono", ui-monospace, monospace'
const DISPLAY = '"Manrope Variable", Manrope, "Helvetica Neue", sans-serif'

/**
 * Crisp uppercase mono label baked to a texture.
 * Returns { texture, aspect } so callers can size a plane without guessing.
 */
export function labelTexture(text, { color = PAL.inkBright, size = 44, weight = 500, font = MONO, track = 0.14 } = {}) {
  const key = `lbl:${text}|${color}|${size}|${weight}|${font}|${track}`
  const cached = texCache.get(key)
  if (cached) return { texture: cached, aspect: cached.userData.aspect }

  const pad = size * 0.7
  const measure = document.createElement('canvas').getContext('2d')
  measure.font = `${weight} ${size}px ${font}`
  const spacing = size * track
  const chars = [...text]
  const w = chars.reduce((acc, ch) => acc + measure.measureText(ch).width + spacing, 0)

  const c = document.createElement('canvas')
  c.width = Math.max(2, Math.ceil(w + pad * 2))
  c.height = Math.ceil(size * 2)
  const ctx = c.getContext('2d')
  ctx.font = `${weight} ${size}px ${font}`
  ctx.fillStyle = color
  ctx.textBaseline = 'middle'
  // Draw char-by-char so letter-spacing matches the site's tracking-label.
  let x = pad
  for (const ch of chars) {
    ctx.fillText(ch, x, c.height / 2)
    x += ctx.measureText(ch).width + spacing
  }

  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  t.userData.aspect = c.width / c.height
  texCache.set(key, t)
  return { texture: t, aspect: t.userData.aspect }
}

/**
 * A label as a flat additive plane, `height` units tall. Additive keeps it
 * reading as projected light rather than a pasted sticker.
 */
export function labelPlane(text, { height = 0.12, color = PAL.inkBright, opacity = 0.9, size = 44, font = MONO } = {}) {
  const { texture, aspect } = labelTexture(text, { color, size, font })
  const m = new THREE.Mesh(
    plane(1, 1),
    mat(`lblmat:${text}|${color}|${opacity}|${font}`, () =>
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    )
  )
  m.scale.set(height * aspect, height, 1)
  return m
}

/** Display-face label, for big numbers on the achievement summit. */
export function numberPlane(text, opts = {}) {
  return labelPlane(text, { font: DISPLAY, size: 96, ...opts })
}

// ---------------------------------------------------------------------------
// Composite helpers
// ---------------------------------------------------------------------------

/** Hairline rectangle outline in the XY plane — the site's panel border, in 3D. */
export function outlineRect(w, h, color = PAL.lineStrong, opacity = 0.6) {
  const hw = w / 2
  const hh = h / 2
  const g = geo(`orect:${w},${h}`, () =>
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-hw, -hh, 0),
      new THREE.Vector3(hw, -hh, 0),
      new THREE.Vector3(hw, hh, 0),
      new THREE.Vector3(-hw, hh, 0),
      new THREE.Vector3(-hw, -hh, 0),
    ])
  )
  return new THREE.Line(g, stroke(color, opacity))
}

/**
 * A holographic panel: translucent fill, hairline border, optional heading and
 * body rows. Used for project cards, architecture plates and blueprint sheets.
 */
export function holoPanel(w, h, { color = PAL.accent, fill = 0.1, title = '', rows = [] } = {}) {
  const g = new THREE.Group()

  const face = new THREE.Mesh(plane(w, h), filmy(color, fill))
  g.add(face)
  g.add(outlineRect(w, h, color, 0.55))

  // Accent bar along the top edge — mirrors the section heading rules.
  const bar = new THREE.Mesh(plane(w * 0.92, h * 0.012), glow(color, 0.8))
  bar.position.set(0, h * 0.42, 0.002)
  g.add(bar)

  if (title) {
    const t = labelPlane(title, { height: h * 0.11, color: PAL.inkBright, opacity: 0.95 })
    t.position.set(-w * 0.46 + (t.scale.x * 0.5), h * 0.28, 0.004)
    g.add(t)
  }

  rows.forEach((row, i) => {
    const r = labelPlane(row, { height: h * 0.072, color, opacity: 0.7 })
    r.position.set(-w * 0.46 + r.scale.x * 0.5, h * 0.06 - i * h * 0.15, 0.004)
    g.add(r)
    const tick = new THREE.Mesh(plane(w * 0.9, h * 0.006), glow(color, 0.25))
    tick.position.set(0, h * 0.06 - i * h * 0.15 - h * 0.055, 0.003)
    g.add(tick)
  })

  return g
}

/**
 * `count` copies of one geometry spaced evenly around a horizontal ring, as a
 * single InstancedMesh.
 *
 * Radial tick marks are everywhere in this world — floor pads, pipeline rings,
 * portal rims — and as individual meshes they were the single largest source of
 * draw calls. One instanced ring is one call.
 */
export function radialInstances(geometry, material, count, radius, { y = 0, faceOut = true, phase = 0 } = {}) {
  const mesh = new THREE.InstancedMesh(geometry, material, count)
  const m4 = new THREE.Matrix4()
  const pos = new THREE.Vector3()
  const q = new THREE.Quaternion()
  const one = new THREE.Vector3(1, 1, 1)
  const up = new THREE.Vector3(0, 1, 0)
  for (let i = 0; i < count; i++) {
    const a = phase + (i / count) * Math.PI * 2
    pos.set(Math.cos(a) * radius, y, Math.sin(a) * radius)
    q.setFromAxisAngle(up, faceOut ? -a : 0)
    m4.compose(pos, q, one)
    mesh.setMatrixAt(i, m4)
  }
  mesh.instanceMatrix.needsUpdate = true
  return mesh
}

/** Thin glowing ring in the XZ plane — orbit paths, pipeline rings, portals. */
export function glowRing(radius, thickness = 0.006, color = PAL.accent, opacity = 0.4) {
  const m = new THREE.Mesh(ring(radius - thickness, radius + thickness, 96), glow(color, opacity, THREE.DoubleSide))
  m.rotation.x = -Math.PI / 2
  return m
}

/** Wireframe cage — system boundaries, data cubes, blueprint volumes. */
export function cage(size, color = PAL.lineStrong, opacity = 0.55) {
  const g = geo(`cage:${size}`, () => new THREE.EdgesGeometry(new THREE.BoxGeometry(size, size, size)))
  return new THREE.LineSegments(g, stroke(color, opacity))
}

/** Additive billboard, for sparks, motes and beacon flares. */
export function flare(color, scale = 1, opacity = 0.8) {
  const s = new THREE.Sprite(
    mat(`flr:${color},${opacity}`, () =>
      new THREE.SpriteMaterial({
        map: softDot(color),
        color,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
  )
  s.scale.setScalar(scale)
  return s
}

/**
 * Drifting mote field inside a box volume. One Points object, animated on the
 * CPU only by rotating/bobbing the whole cloud — cost is flat.
 */
export function moteField(count, spread, color = PAL.inkDim, size = 0.03, opacity = 0.5) {
  const pos = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * spread[0]
    pos[i * 3 + 1] = Math.random() * spread[1]
    pos[i * 3 + 2] = (Math.random() - 0.5) * spread[2]
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const m = new THREE.Points(
    g,
    mat(`mote:${color},${size},${opacity}`, () =>
      new THREE.PointsMaterial({
        color,
        size,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      })
    )
  )
  m.userData.homeY = pos.slice()
  return m
}

// ---------------------------------------------------------------------------
// Math
// ---------------------------------------------------------------------------

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
export const lerp = (a, b, t) => a + (b - a) * t
export const smoothstep = (t) => {
  const x = clamp(t)
  return x * x * (3 - 2 * x)
}
/** Frame-rate independent exponential approach. */
export const damp = (current, target, rate, dt) => lerp(current, target, 1 - Math.exp(-rate * dt))
/** 1 at `center`, falling to 0 at ±`width`. Drives per-stage weights. */
export const bump = (v, center, width) => clamp(1 - Math.abs(v - center) / width)
