import * as THREE from 'three'
import {
  PAL, box, sphere, cyl, torus, plane, ring, octa, icosa,
  solid, glow, filmy, stroke, labelPlane, holoPanel, cage, flare, clamp, radialInstances,
} from './kit'
import { projects, experience, architectureLayers, techGroups, achievements } from '../../data/content.js'

/**
 * The persistent prop system.
 *
 * Each section of the portfolio hands the character one or more props. A prop
 * animates in, flies magnetically to a named socket, and stays there for the
 * rest of the journey — so by the contact section the silhouette is carrying
 * the whole career.
 *
 * Attachment is done in *socket-local* space: a prop is parented to its socket
 * from the very first frame and its local transform is interpolated from a
 * far-off `from` offset to its resting `at`. Two consequences fall out for
 * free — the flight is always relative to the moving character (so it can
 * never visually detach), and because the interpolation is a pure function of
 * scroll progress, scrolling back reverses the attachment exactly.
 *
 * Fades are done with scale, never material opacity: materials are shared
 * across the whole world by kit.js, so mutating opacity would leak into
 * unrelated objects.
 */

const TAU = Math.PI * 2

// ---------------------------------------------------------------------------
// Small shared builders
// ---------------------------------------------------------------------------

/** A live material this prop owns outright — safe to animate per-frame. */
const own = (color, opacity = 0.8, additive = true) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: false,
  })

const mCase = () => solid(PAL.surface2, { rough: 0.55, metal: 0.35 })
const mShell = () => solid(PAL.hoodieHi, { rough: 0.7, metal: 0.1 })
const mMetal = () => solid(PAL.lineStrong, { rough: 0.35, metal: 0.7 })

/** Hairline-outlined slab — the studio panel, as an object. */
function slab(w, h, d, color = PAL.lineStrong) {
  const g = new THREE.Group()
  g.add(new THREE.Mesh(box(w, h, d), mCase()))
  const edge = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)),
    stroke(color, 0.55)
  )
  g.add(edge)
  return g
}

/** Distribute children evenly around a ring on the XZ plane, facing outward. */
function onRing(group, items, radius, { face = true, y = 0, phase = 0 } = {}) {
  items.forEach((child, i) => {
    const a = phase + (i / items.length) * TAU
    child.position.set(Math.cos(a) * radius, y, Math.sin(a) * radius)
    if (face) child.rotation.y = -a + Math.PI / 2
    group.add(child)
  })
  return group
}

// ---------------------------------------------------------------------------
// ABOUT — engineering foundations
// ---------------------------------------------------------------------------

/** Laptop backpack: the tool of the trade, worn. */
function laptopBackpack() {
  const g = new THREE.Group()

  const bodyG = slab(0.3, 0.38, 0.16)
  bodyG.position.set(0, 0, -0.09)
  g.add(bodyG)

  // Front pocket + accent zip.
  const pocket = new THREE.Mesh(box(0.22, 0.16, 0.05), mShell())
  pocket.position.set(0, -0.08, -0.185)
  g.add(pocket)
  const zip = new THREE.Mesh(box(0.2, 0.008, 0.008), glow(PAL.accent, 0.7))
  zip.position.set(0, 0.005, -0.212)
  g.add(zip)

  // A laptop lid peeking out of the top — reads instantly at any distance.
  const lid = new THREE.Mesh(box(0.26, 0.11, 0.022), mMetal())
  lid.position.set(0, 0.21, -0.075)
  lid.rotation.x = 0.14
  g.add(lid)
  const screen = new THREE.Mesh(plane(0.23, 0.085), glow(PAL.accentSoft, 0.32))
  screen.position.set(0, 0.212, -0.062)
  screen.rotation.x = 0.14
  g.add(screen)

  // Straps arcing forward over the shoulders.
  for (const s of [1, -1]) {
    const strap = new THREE.Mesh(box(0.052, 0.36, 0.03), mShell())
    strap.position.set(0.14 * s, 0.05, 0.055)
    strap.rotation.x = -0.42
    g.add(strap)
  }

  const hum = new THREE.Mesh(plane(0.32, 0.32), own(PAL.accent, 0.1))
  hum.position.set(0, 0, -0.18)
  g.add(hum)
  g.userData.tick = (t) => {
    hum.material.opacity = 0.06 + Math.sin(t * 2.2) * 0.03
    screen.position.z = -0.062 + Math.sin(t * 1.4) * 0.001
  }
  return g
}

/** Blueprint tube: system thinking, carried. */
function blueprintTube() {
  const g = new THREE.Group()
  const tube = new THREE.Mesh(cyl(0.055, 0.055, 0.46, 16), mCase())
  g.add(tube)
  for (const y of [0.23, -0.23]) {
    const capR = new THREE.Mesh(torus(0.057, 0.014, 6, 18), mMetal())
    capR.position.y = y
    capR.rotation.x = Math.PI / 2
    g.add(capR)
  }
  const band = new THREE.Mesh(torus(0.058, 0.008, 6, 18), glow(PAL.accent, 0.6))
  band.rotation.x = Math.PI / 2
  band.position.y = 0.06
  g.add(band)

  // A rolled blueprint sheet, edge glowing out of the top.
  const sheet = new THREE.Mesh(cyl(0.038, 0.038, 0.1, 12, true), filmy(PAL.silver, 0.4))
  sheet.position.y = 0.28
  g.add(sheet)
  const rim = new THREE.Mesh(ring(0.03, 0.04, 20), glow(PAL.silver, 0.7, THREE.DoubleSide))
  rim.position.y = 0.33
  rim.rotation.x = -Math.PI / 2
  g.add(rim)

  g.userData.tick = (t) => {
    rim.scale.setScalar(1 + Math.sin(t * 2) * 0.06)
  }
  return g
}

// ---------------------------------------------------------------------------
// EXPERIENCE — professional growth
// ---------------------------------------------------------------------------

/** Achievement badges, pinned to the chest. */
function badgeCluster() {
  const g = new THREE.Group()
  const tones = [PAL.accent, PAL.silver, PAL.gold]
  tones.forEach((c, i) => {
    const b = new THREE.Group()
    const hex = new THREE.Mesh(cyl(0.036, 0.036, 0.012, 6), mMetal())
    hex.rotation.x = Math.PI / 2
    b.add(hex)
    const rimM = new THREE.Mesh(torus(0.038, 0.005, 5, 6), glow(c, 0.85))
    b.add(rimM)
    const pip = new THREE.Mesh(octa(0.013), glow(c, 1))
    pip.position.z = 0.012
    b.add(pip)
    b.position.set((i - 1) * 0.062, -Math.abs(i - 1) * 0.028, 0)
    b.userData.pip = pip
    g.add(b)
  })
  g.userData.tick = (t) => {
    g.children.forEach((b, i) => {
      b.userData.pip.scale.setScalar(1 + Math.sin(t * 2.4 + i * 1.3) * 0.22)
    })
  }
  return g
}

/** Company tags on a carabiner — one per role, straight from the data. */
function companyTags() {
  const g = new THREE.Group()
  const clip = new THREE.Mesh(torus(0.03, 0.007, 6, 16), mMetal())
  clip.rotation.y = Math.PI / 2
  g.add(clip)

  experience.forEach((job, i) => {
    const tag = new THREE.Group()
    const card = new THREE.Mesh(plane(0.15, 0.058), filmy(PAL.ink, 0.24))
    tag.add(card)
    tag.add(labelPlane(job.company, { height: 0.03, color: PAL.inkBright, opacity: 0.9 }))
    const edge = new THREE.Mesh(plane(0.15, 0.005), glow(i === 0 ? PAL.accent : PAL.inkDim, 0.7))
    edge.position.y = -0.032
    tag.add(edge)
    tag.position.set(0, -0.07 - i * 0.072, i * 0.006)
    tag.rotation.y = 0.2 - i * 0.18
    g.add(tag)
  })

  g.userData.tick = (t) => {
    g.children.forEach((c, i) => {
      if (i === 0) return
      c.rotation.z = Math.sin(t * 1.3 + i * 0.7) * 0.09
    })
  }
  return g
}

/** Career milestone markers, orbiting at hip height. */
function milestoneMarkers() {
  const g = new THREE.Group()
  const years = ['2021', '2022', '2023', 'NOW']
  const items = years.map((y, i) => {
    const m = new THREE.Group()
    const post = new THREE.Mesh(box(0.012, 0.14, 0.012), mMetal())
    m.add(post)
    const head = new THREE.Mesh(box(0.11, 0.05, 0.012), filmy(PAL.ink, 0.22))
    head.position.y = 0.1
    m.add(head)
    const lab = labelPlane(y, { height: 0.028, color: i === 3 ? PAL.accent : PAL.ink, opacity: 0.95 })
    lab.position.set(0, 0.1, 0.009)
    m.add(lab)
    const foot = new THREE.Mesh(octa(0.016), glow(i === 3 ? PAL.accent : PAL.inkDim, 0.9))
    foot.position.y = -0.08
    m.add(foot)
    return m
  })
  onRing(g, items, 0.9)
  g.userData.tick = (t) => {
    g.children.forEach((c, i) => {
      c.position.y = Math.sin(t * 1.1 + i * 1.6) * 0.03
    })
  }
  return g
}

// ---------------------------------------------------------------------------
// PROJECTS — delivered products
// ---------------------------------------------------------------------------

/** Holographic project cards, one per shipped platform. */
function holoCards() {
  const g = new THREE.Group()
  const items = projects.map((p) =>
    holoPanel(0.4, 0.26, {
      color: p.color,
      fill: 0.1,
      title: p.name,
      rows: [p.category],
    })
  )
  onRing(g, items, 0.98, { phase: 0.4 })
  g.userData.tick = (t) => {
    g.children.forEach((c, i) => {
      c.position.y = Math.sin(t * 0.9 + i * 1.4) * 0.05
      c.rotation.z = Math.sin(t * 0.7 + i) * 0.03
    })
  }
  return g
}

/**
 * Orbiting application cubes. Two instanced draws for the whole swarm: a solid
 * core and a larger additive shell that stands in for a glowing wireframe.
 */
function appCubes() {
  const COUNT = 14
  const g = new THREE.Group()
  const core = new THREE.InstancedMesh(box(0.07, 0.07, 0.07), mCase(), COUNT)
  const shell = new THREE.InstancedMesh(box(0.084, 0.084, 0.084), glow(PAL.accentSoft, 0.16), COUNT)
  g.add(core, shell)

  const seeds = []
  for (let i = 0; i < COUNT; i++) {
    seeds.push({
      a: Math.random() * TAU,
      r: 0.66 + Math.random() * 0.26,
      y: (Math.random() - 0.5) * 0.36,
      s: 0.55 + Math.random() * 0.7,
      sp: 0.18 + Math.random() * 0.26,
      spin: (Math.random() - 0.5) * 1.4,
    })
  }

  const m4 = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const e = new THREE.Euler()
  const v = new THREE.Vector3()
  const sv = new THREE.Vector3()

  g.userData.tick = (t) => {
    for (let i = 0; i < COUNT; i++) {
      const s = seeds[i]
      const a = s.a + t * s.sp
      v.set(Math.cos(a) * s.r, s.y + Math.sin(t * 0.8 + i) * 0.04, Math.sin(a) * s.r)
      e.set(t * s.spin, a, t * s.spin * 0.6)
      q.setFromEuler(e)
      sv.setScalar(s.s)
      m4.compose(v, q, sv)
      core.setMatrixAt(i, m4)
      shell.setMatrixAt(i, m4)
    }
    core.instanceMatrix.needsUpdate = true
    shell.instanceMatrix.needsUpdate = true
  }
  return g
}

/** A mini project module clipped to the hip, status LEDs blinking. */
function projectModule() {
  const g = new THREE.Group()
  g.add(slab(0.13, 0.17, 0.06))
  const leds = []
  projects.forEach((p, i) => {
    const led = new THREE.Mesh(sphere(0.011, 8, 6), own(p.color, 0.9))
    led.position.set(-0.04 + (i % 2) * 0.028, 0.05 - Math.floor(i / 2) * 0.03, 0.032)
    g.add(led)
    leds.push(led)
  })
  const vent = new THREE.Mesh(plane(0.09, 0.03), glow(PAL.accent, 0.3))
  vent.position.set(0, -0.05, 0.032)
  g.add(vent)
  g.userData.tick = (t) => {
    leds.forEach((l, i) => {
      l.material.opacity = 0.35 + (Math.sin(t * 3 + i * 2.1) * 0.5 + 0.5) * 0.6
    })
  }
  return g
}

// ---------------------------------------------------------------------------
// DATA ENGINEERING — data systems and architecture
// ---------------------------------------------------------------------------

/** The data cube: a caged volume with medallion layers stacked inside. */
function dataCube() {
  const g = new THREE.Group()
  g.add(cage(0.19, PAL.silver, 0.6))
  const inner = new THREE.Mesh(box(0.15, 0.15, 0.15), filmy(PAL.silver, 0.08))
  g.add(inner)

  const tones = [PAL.bronze, PAL.silver, PAL.gold]
  const layers = tones.map((c, i) => {
    const l = new THREE.Mesh(box(0.13, 0.012, 0.13), own(c, 0.75))
    l.position.y = -0.045 + i * 0.045
    g.add(l)
    return l
  })
  const core = flare(PAL.gold, 0.16, 0.55)
  g.add(core)

  g.userData.tick = (t) => {
    g.rotation.y = t * 0.4
    layers.forEach((l, i) => {
      l.position.y = -0.045 + i * 0.045 + Math.sin(t * 1.6 + i * 1.2) * 0.006
      l.material.opacity = 0.55 + Math.sin(t * 2 + i) * 0.2
    })
    core.scale.setScalar(0.15 + Math.sin(t * 2.4) * 0.02)
  }
  return g
}

/** ETL pipeline ring: bronze → silver → gold, concentric at the feet. */
function etlRing() {
  const g = new THREE.Group()
  const tones = [
    { c: PAL.bronze, r: 0.72 },
    { c: PAL.silver, r: 0.86 },
    { c: PAL.gold, r: 1.0 },
  ]
  const rings = tones.map(({ c, r }) => {
    const grp = new THREE.Group()
    const band = new THREE.Mesh(ring(r - 0.012, r + 0.012, 96), own(c, 0.4))
    band.rotation.x = -Math.PI / 2
    grp.add(band)
    // Segment ticks, so the ring reads as a pipeline and not a halo. Instanced:
    // this prop stays equipped for the rest of the journey, so 24 loose meshes
    // per ring would be a permanent tax on every remaining frame.
    grp.add(radialInstances(box(0.03, 0.004, 0.008), own(c, 0.6), 24, r, { y: 0.004 }))
    g.add(grp)
    return { grp, band }
  })
  g.userData.tick = (t) => {
    rings.forEach((r, i) => {
      r.grp.rotation.y = t * (0.24 - i * 0.09) * (i % 2 ? -1 : 1)
      r.band.material.opacity = 0.28 + Math.sin(t * 1.5 + i * 2) * 0.12
    })
  }
  return g
}

/** Streaming particles riding the pipeline rings. */
function streamParticles() {
  const COUNT = 90
  const pos = new Float32Array(COUNT * 3)
  const seeds = []
  for (let i = 0; i < COUNT; i++) {
    seeds.push({
      a: Math.random() * TAU,
      r: [0.72, 0.86, 1.0][i % 3],
      sp: 0.5 + Math.random() * 0.7,
      y: Math.random() * 0.05,
    })
  }
  const geom = new THREE.BufferGeometry()
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const mat = new THREE.PointsMaterial({
    size: 0.03,
    color: PAL.gold,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const pts = new THREE.Points(geom, mat)
  const g = new THREE.Group()
  g.add(pts)
  g.userData.tick = (t) => {
    for (let i = 0; i < COUNT; i++) {
      const s = seeds[i]
      const a = s.a + t * s.sp
      pos[i * 3] = Math.cos(a) * s.r
      pos[i * 3 + 1] = s.y + Math.sin(t * 3 + i) * 0.015
      pos[i * 3 + 2] = Math.sin(a) * s.r
    }
    geom.attributes.position.needsUpdate = true
  }
  return g
}

// ---------------------------------------------------------------------------
// ARCHITECTURE — system design expertise
// ---------------------------------------------------------------------------

/** API nodes: a small service mesh orbiting overhead. */
function apiNodes() {
  const g = new THREE.Group()
  const R = 0.62
  const nodes = []
  const N = 5
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU
    const n = new THREE.Group()
    n.position.set(Math.cos(a) * R, (i % 2 ? 0.05 : -0.05), Math.sin(a) * R)
    const coreM = new THREE.Mesh(icosa(0.03, 1), own(PAL.accent, 0.95))
    n.add(coreM)
    n.add(flare(PAL.accent, 0.2, 0.4))
    g.add(n)
    nodes.push(n)
  }
  // Mesh edges between neighbours — rebuilt once, then just rotated.
  const pts = []
  for (let i = 0; i < N; i++) {
    for (let j = i + 1; j < N; j++) {
      if ((j - i) % 2 === 0) continue
      pts.push(nodes[i].position.clone(), nodes[j].position.clone())
    }
  }
  const edges = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(pts),
    stroke(PAL.accentSoft, 0.3)
  )
  g.add(edges)

  g.userData.tick = (t) => {
    g.rotation.y = t * 0.32
    nodes.forEach((n, i) => {
      const p = 0.7 + Math.sin(t * 3 + i * 1.7) * 0.3
      n.children[0].material.opacity = 0.55 + p * 0.45
      n.children[1].scale.setScalar(0.16 + p * 0.1)
    })
  }
  return g
}

/** System layer plates, worn across the back like a shield of the stack. */
function layerPlates() {
  const g = new THREE.Group()
  const plates = architectureLayers.map((l, i) => {
    const p = new THREE.Group()
    const face = new THREE.Mesh(plane(0.24, 0.036), filmy(l.color, 0.22))
    p.add(face)
    const edge = new THREE.Mesh(plane(0.24, 0.004), own(l.color, 0.7))
    edge.position.y = -0.02
    p.add(edge)
    p.position.set(0, 0.11 - i * 0.045, -i * 0.012)
    p.rotation.x = -0.12
    g.add(p)
    return { p, edge }
  })
  g.userData.tick = (t) => {
    plates.forEach(({ p, edge }, i) => {
      p.position.z = -i * 0.012 + Math.sin(t * 1.4 + i * 0.8) * 0.005
      edge.material.opacity = 0.4 + Math.sin(t * 2.2 - i * 0.9) * 0.3
    })
  }
  return g
}

/** Database core, held in front of the chest — the system's heart. */
function dbCore() {
  const g = new THREE.Group()
  const discs = []
  for (let i = 0; i < 3; i++) {
    const d = new THREE.Mesh(cyl(0.075, 0.075, 0.026, 22), mMetal())
    d.position.y = -0.03 + i * 0.03
    g.add(d)
    const rimM = new THREE.Mesh(torus(0.077, 0.005, 5, 24), own(PAL.accent, 0.7))
    rimM.rotation.x = Math.PI / 2
    rimM.position.y = d.position.y
    g.add(rimM)
    discs.push(rimM)
  }
  const shell = new THREE.Mesh(cyl(0.085, 0.085, 0.11, 22, true), filmy(PAL.accentSoft, 0.1))
  g.add(shell)
  g.add(flare(PAL.accent, 0.3, 0.32))

  g.userData.tick = (t) => {
    g.rotation.y = -t * 0.55
    discs.forEach((d, i) => {
      d.material.opacity = 0.35 + (Math.sin(t * 2.6 - i * 1.1) * 0.5 + 0.5) * 0.5
    })
  }
  return g
}

// ---------------------------------------------------------------------------
// TECH STACK — technical expertise
// ---------------------------------------------------------------------------

/** Floating technology icons — one labelled chit per stack group. */
function techIcons() {
  const g = new THREE.Group()
  const picks = techGroups.map((grp) => ({ label: grp.group, color: grp.accent, item: grp.items[0] }))
  const items = picks.map(({ label, color }) => {
    const chip = new THREE.Group()
    const face = new THREE.Mesh(plane(0.3, 0.09), filmy(color, 0.2))
    chip.add(face)
    chip.add(labelPlane(label, { height: 0.045, color: PAL.inkBright, opacity: 0.9 }))
    const bar = new THREE.Mesh(plane(0.3, 0.005), glow(color, 0.75))
    bar.position.y = -0.05
    chip.add(bar)
    const dot = new THREE.Mesh(sphere(0.012, 8, 6), glow(color, 1))
    dot.position.set(-0.165, 0, 0)
    chip.add(dot)
    return chip
  })
  onRing(g, items, 1.2, { phase: 0.2 })
  g.userData.tick = (t) => {
    g.children.forEach((c, i) => {
      c.position.y = Math.sin(t * 0.8 + i * 1.1) * 0.09
      c.rotation.x = Math.sin(t * 0.6 + i) * 0.06
    })
  }
  return g
}

/** Cloud infrastructure symbol, hovering above the head. */
function cloudSymbol() {
  const g = new THREE.Group()
  const puff = new THREE.Group()
  const blobs = [
    [0, 0, 0, 0.075],
    [0.075, 0.015, 0, 0.055],
    [-0.075, 0.01, 0, 0.05],
    [0.03, 0.05, 0, 0.045],
  ]
  blobs.forEach(([x, y, z, r]) => {
    const b = new THREE.Mesh(sphere(r, 14, 10), filmy(PAL.silver, 0.3))
    b.position.set(x, y, z)
    puff.add(b)
  })
  g.add(puff)
  const base = new THREE.Mesh(plane(0.2, 0.005), glow(PAL.accent, 0.7))
  base.position.y = -0.055
  g.add(base)
  // Three rain-lines: infrastructure delivering downward.
  const drops = [-0.06, 0, 0.06].map((x) => {
    const d = new THREE.Mesh(box(0.004, 0.05, 0.004), own(PAL.accentSoft, 0.6))
    d.position.set(x, -0.11, 0)
    g.add(d)
    return d
  })
  g.userData.tick = (t) => {
    puff.position.y = Math.sin(t * 1.1) * 0.014
    drops.forEach((d, i) => {
      const k = (t * 0.9 + i * 0.33) % 1
      d.position.y = -0.09 - k * 0.1
      d.material.opacity = 0.65 * (1 - k)
    })
  }
  return g
}

/** Development tools on the belt — the everyday kit. */
function devTools() {
  const g = new THREE.Group()
  const loop = new THREE.Mesh(torus(0.026, 0.006, 5, 14), mMetal())
  loop.rotation.y = Math.PI / 2
  g.add(loop)

  const wrench = new THREE.Mesh(box(0.016, 0.11, 0.01), mMetal())
  wrench.position.set(-0.022, -0.06, 0)
  wrench.rotation.z = 0.16
  g.add(wrench)
  const jaw = new THREE.Mesh(torus(0.017, 0.005, 5, 12, Math.PI * 1.4), mMetal())
  jaw.position.set(-0.03, -0.115, 0)
  g.add(jaw)

  const term = new THREE.Group()
  term.add(new THREE.Mesh(box(0.06, 0.045, 0.012), mCase()))
  const scr = new THREE.Mesh(plane(0.05, 0.032), glow(PAL.accent, 0.5))
  scr.position.z = 0.008
  term.add(scr)
  term.position.set(0.026, -0.05, 0.004)
  term.rotation.z = -0.12
  g.add(term)

  const cursor = new THREE.Mesh(box(0.007, 0.008, 0.002), own(PAL.accentSoft, 1))
  cursor.position.set(0.01, -0.05, 0.012)
  g.add(cursor)

  g.userData.tick = (t) => {
    cursor.material.opacity = Math.sin(t * 4) > 0 ? 0.95 : 0.1
    wrench.rotation.z = 0.16 + Math.sin(t * 1.2) * 0.05
  }
  return g
}

// ---------------------------------------------------------------------------
// ACHIEVEMENTS — impact
// ---------------------------------------------------------------------------

/** The trophy, held high. */
function trophy() {
  const g = new THREE.Group()
  const goldM = solid(PAL.gold, { rough: 0.28, metal: 0.85, emissive: PAL.gold, ei: 0.18 })

  const cupG = new THREE.Mesh(cyl(0.075, 0.042, 0.1, 20), goldM)
  cupG.position.y = 0.12
  g.add(cupG)
  const lip = new THREE.Mesh(torus(0.076, 0.008, 6, 22), goldM)
  lip.position.y = 0.17
  lip.rotation.x = Math.PI / 2
  g.add(lip)
  for (const s of [1, -1]) {
    const handle = new THREE.Mesh(torus(0.032, 0.007, 5, 16, Math.PI * 1.1), goldM)
    handle.position.set(0.082 * s, 0.13, 0)
    handle.rotation.z = s > 0 ? -0.4 : Math.PI + 0.4
    g.add(handle)
  }
  const stem = new THREE.Mesh(cyl(0.016, 0.022, 0.06, 14), goldM)
  stem.position.y = 0.04
  g.add(stem)
  const baseM = new THREE.Mesh(cyl(0.05, 0.056, 0.028, 20), mMetal())
  baseM.position.y = 0
  g.add(baseM)

  const shine = flare(PAL.gold, 0.4, 0.42)
  shine.position.y = 0.14
  g.add(shine)

  g.userData.tick = (t) => {
    g.rotation.y = Math.sin(t * 0.5) * 0.3
    shine.scale.setScalar(0.36 + Math.sin(t * 2.2) * 0.06)
  }
  return g
}

/** Stars, wheeling overhead. */
function stars() {
  const g = new THREE.Group()
  const items = []
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU
    const s = new THREE.Group()
    const st = new THREE.Mesh(octa(0.028, 0), own(PAL.gold, 0.9))
    s.add(st)
    s.add(flare(PAL.gold, 0.16, 0.5))
    s.position.set(Math.cos(a) * 0.5, Math.sin(a * 2) * 0.06, Math.sin(a) * 0.5)
    g.add(s)
    items.push(s)
  }
  g.userData.tick = (t) => {
    g.rotation.y = -t * 0.3
    items.forEach((s, i) => {
      const tw = 0.5 + Math.sin(t * 3.2 + i * 1.9) * 0.5
      s.children[0].material.opacity = 0.35 + tw * 0.65
      s.children[0].rotation.set(t * 0.9 + i, t * 1.2, 0)
      s.children[1].scale.setScalar(0.12 + tw * 0.1)
    })
  }
  return g
}

/** Achievement markers on the shoulder — the numbers, worn as rank. */
function achievementMarkers() {
  const g = new THREE.Group()
  achievements.slice(0, 3).forEach((a, i) => {
    const bar = new THREE.Group()
    const face = new THREE.Mesh(plane(0.1, 0.026), filmy(PAL.gold, 0.3))
    bar.add(face)
    bar.add(labelPlane(`${a.value}${a.suffix}`, { height: 0.022, color: PAL.gold, opacity: 0.95 }))
    bar.position.set(0, i * 0.034, 0)
    bar.rotation.x = -0.4
    g.add(bar)
  })
  g.userData.tick = (t) => {
    g.children.forEach((c, i) => {
      c.position.z = Math.sin(t * 1.6 + i) * 0.004
    })
  }
  return g
}

// ---------------------------------------------------------------------------
// CONTACT — collaboration
// ---------------------------------------------------------------------------

/** Communication beacon, clipped to the belt and pulsing. */
function beacon() {
  const g = new THREE.Group()
  g.add(slab(0.05, 0.07, 0.04))
  const mast = new THREE.Mesh(cyl(0.004, 0.005, 0.11, 8), mMetal())
  mast.position.y = 0.085
  g.add(mast)
  const tip = new THREE.Mesh(sphere(0.014, 10, 8), own(PAL.accent, 1))
  tip.position.y = 0.15
  g.add(tip)
  const halo = flare(PAL.accent, 0.2, 0.5)
  halo.position.y = 0.15
  g.add(halo)

  const waves = [0, 1, 2].map(() => {
    const w = new THREE.Mesh(ring(0.02, 0.024, 24), own(PAL.accent, 0.5))
    w.rotation.x = -Math.PI / 2
    w.position.y = 0.15
    g.add(w)
    return w
  })

  g.userData.tick = (t) => {
    const p = (Math.sin(t * 3) * 0.5 + 0.5)
    tip.material.opacity = 0.4 + p * 0.6
    halo.scale.setScalar(0.16 + p * 0.08)
    waves.forEach((w, i) => {
      const k = (t * 0.7 + i / 3) % 1
      w.scale.setScalar(1 + k * 5)
      w.material.opacity = 0.5 * (1 - k)
    })
  }
  return g
}

/** Network signal device on the shoulder — a small dish, sweeping. */
function signalDevice() {
  const g = new THREE.Group()
  const mount = new THREE.Mesh(box(0.04, 0.02, 0.04), mCase())
  g.add(mount)
  const dishG = new THREE.Group()
  const dish = new THREE.Mesh(sphere(0.045, 16, 10, 0, TAU, 0, Math.PI * 0.42), mMetal())
  dish.rotation.x = Math.PI
  dishG.add(dish)
  const inner = new THREE.Mesh(ring(0.01, 0.042, 24), glow(PAL.accentSoft, 0.35, THREE.DoubleSide))
  inner.position.y = -0.012
  inner.rotation.x = -Math.PI / 2
  dishG.add(inner)
  const feed = new THREE.Mesh(sphere(0.008, 8, 6), own(PAL.accent, 1))
  feed.position.y = -0.03
  dishG.add(feed)
  dishG.position.y = 0.048
  dishG.rotation.z = -0.5
  g.add(dishG)

  g.userData.tick = (t) => {
    dishG.rotation.y = Math.sin(t * 0.6) * 0.8
    dishG.rotation.z = -0.5 + Math.sin(t * 0.42) * 0.16
    feed.material.opacity = 0.4 + (Math.sin(t * 5) * 0.5 + 0.5) * 0.6
  }
  return g
}

/** The connection portal — a wide ring the finished character stands inside. */
function portal() {
  const g = new THREE.Group()

  const outer = new THREE.Mesh(ring(1.16, 1.2, 128), own(PAL.accent, 0.5))
  outer.rotation.x = -Math.PI / 2
  g.add(outer)
  const inner = new THREE.Mesh(ring(1.02, 1.04, 128), own(PAL.accentSoft, 0.28))
  inner.rotation.x = -Math.PI / 2
  g.add(inner)

  // Rotating arc segments, so the portal reads as machinery, not decoration.
  const arcs = [0, 1, 2].map((i) => {
    const a = new THREE.Mesh(ring(1.06, 1.14, 48, (i / 3) * TAU, 0.7), own(PAL.accent, 0.3))
    a.rotation.x = -Math.PI / 2
    g.add(a)
    return a
  })

  // Uplight columns around the rim.
  const posts = []
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * TAU
    const p = new THREE.Mesh(box(0.014, 0.5, 0.014), own(PAL.accentSoft, 0.24))
    p.position.set(Math.cos(ang) * 1.13, 0.25, Math.sin(ang) * 1.13)
    g.add(p)
    posts.push(p)
  }

  g.userData.tick = (t) => {
    arcs.forEach((a, i) => {
      a.rotation.z = t * (0.4 + i * 0.18) * (i % 2 ? -1 : 1)
      a.material.opacity = 0.18 + Math.sin(t * 1.4 + i * 2) * 0.12
    })
    outer.material.opacity = 0.38 + Math.sin(t * 1.1) * 0.12
    posts.forEach((p, i) => {
      p.material.opacity = 0.12 + (Math.sin(t * 2 - i * 0.5) * 0.5 + 0.5) * 0.2
      p.scale.y = 0.85 + Math.sin(t * 1.7 + i * 0.6) * 0.15
    })
  }
  return g
}

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

/**
 * `at`    — resting local transform inside the socket
 * `from`  — where the prop first appears, in the same local space
 * `t0/t1` — section progress window over which it flies home
 */
export const PROPS = [
  // About — engineering foundations
  { id: 'backpack', stage: 'about', label: 'Laptop backpack', socket: 'backA', at: [0, 0, 0], from: [0, 0.4, -2.6], t0: 0.16, t1: 0.54, build: laptopBackpack },
  { id: 'blueprint', stage: 'about', label: 'Blueprint tube', socket: 'backB', at: [0, 0, 0], rot: [0.2, 0, 0.38], from: [1.9, 0.9, -1.6], t0: 0.34, t1: 0.74, build: blueprintTube },

  // Experience — professional growth
  { id: 'badges', stage: 'experience', label: 'Achievement badges', socket: 'chestBadge', at: [0, 0, 0], from: [1.4, 0.5, 0.9], t0: 0.14, t1: 0.48, build: badgeCluster },
  { id: 'tags', stage: 'experience', label: 'Company tags', socket: 'hipR', at: [0, 0, 0], from: [-1.5, 0.3, 0.6], t0: 0.3, t1: 0.66, build: companyTags },
  { id: 'milestones', stage: 'experience', label: 'Career milestones', socket: 'orbitLow', at: [0, 0, 0], from: [0, 2.2, 0], t0: 0.44, t1: 0.86, build: milestoneMarkers },

  // Projects — delivered products
  { id: 'holocards', stage: 'projects', label: 'Project cards', socket: 'orbitMid', at: [0, 0, 0], from: [0, 2.6, 0], t0: 0.12, t1: 0.56, build: holoCards },
  { id: 'appcubes', stage: 'projects', label: 'Application cubes', socket: 'orbitHigh', at: [0, 0, 0], from: [0, 3.2, 0], t0: 0.3, t1: 0.72, build: appCubes },
  { id: 'module', stage: 'projects', label: 'Project module', socket: 'hipL', at: [0, 0, 0], from: [1.6, 0.2, 0.8], t0: 0.46, t1: 0.86, build: projectModule },

  // Data engineering — data systems
  { id: 'datacube', stage: 'data', label: 'Data cube', socket: 'handL', at: [0, -0.06, 0.04], from: [1.3, 0.9, 1.2], t0: 0.14, t1: 0.5, build: dataCube },
  { id: 'etlring', stage: 'data', label: 'ETL pipeline ring', socket: 'orbitBase', at: [0, 0, 0], from: [0, -1.6, 0], t0: 0.3, t1: 0.7, build: etlRing },
  { id: 'stream', stage: 'data', label: 'Streaming particles', socket: 'orbitBase', at: [0, 0.02, 0], from: [0, -1.2, 0], t0: 0.46, t1: 0.9, build: streamParticles },

  // Architecture — system design
  { id: 'dbcore', stage: 'architecture', label: 'Database core', socket: 'core', at: [0, 0, 0], from: [0, 0.6, 2.2], t0: 0.12, t1: 0.5, build: dbCore },
  { id: 'plates', stage: 'architecture', label: 'System layers', socket: 'backC', at: [0, 0, 0], rot: [0, 0, -0.22], from: [-1.8, 0.6, -1.4], t0: 0.28, t1: 0.68, build: layerPlates },
  { id: 'apinodes', stage: 'architecture', label: 'API nodes', socket: 'orbitTop', at: [0, 0, 0], from: [0, 2.8, 0], t0: 0.44, t1: 0.88, build: apiNodes },

  // Tech stack — technical expertise
  { id: 'techicons', stage: 'stack', label: 'Technology icons', socket: 'orbitWide', at: [0, 0, 0], from: [0, 2.4, 0], t0: 0.12, t1: 0.58, build: techIcons },
  { id: 'cloud', stage: 'stack', label: 'Cloud infrastructure', socket: 'halo', at: [0, 0, 0], from: [0, 2.0, 0], t0: 0.3, t1: 0.7, build: cloudSymbol },
  { id: 'devtools', stage: 'stack', label: 'Development tools', socket: 'beltL', at: [0, 0, 0], from: [1.4, -0.4, 0.9], t0: 0.46, t1: 0.86, build: devTools },

  // Achievements — impact
  { id: 'trophy', stage: 'achievements', label: 'Trophy', socket: 'handR', at: [0, -0.02, 0.03], from: [-1.5, 1.4, 1.1], t0: 0.14, t1: 0.52, build: trophy },
  { id: 'stars', stage: 'achievements', label: 'Stars', socket: 'halo', at: [0, 0.12, 0], from: [0, 2.4, 0], t0: 0.3, t1: 0.74, build: stars },
  { id: 'markers', stage: 'achievements', label: 'Achievement markers', socket: 'shoulderR', at: [0, 0, 0], from: [-1.3, 0.9, 0.6], t0: 0.46, t1: 0.88, build: achievementMarkers },

  // Contact — collaboration
  { id: 'beacon', stage: 'contact', label: 'Communication beacon', socket: 'beltR', at: [0, 0, 0], from: [-1.2, -0.3, 1.0], t0: 0.1, t1: 0.44, build: beacon },
  { id: 'signal', stage: 'contact', label: 'Network signal', socket: 'shoulderL', at: [0, 0, 0], from: [1.5, 1.0, 0.8], t0: 0.24, t1: 0.6, build: signalDevice },
  { id: 'portal', stage: 'contact', label: 'Connection portal', socket: 'orbitPortal', at: [0, 0, 0], from: [0, -2.2, 0], t0: 0.38, t1: 0.82, build: portal },
]

export const PROP_COUNT = PROPS.length

/**
 * Wraps a prop with its attachment state machine.
 *
 * `setProgress(p)` is called every frame with the section-relative progress
 * that owns this prop; p is monotonic in scroll, so the whole lifecycle —
 * dormant, flying, snapped — is reversible without any special-casing.
 */
export function mountProp(spec, socket) {
  const group = spec.build()
  group.visible = false
  socket.add(group)

  const at = new THREE.Vector3().fromArray(spec.at || [0, 0, 0])
  const from = new THREE.Vector3().fromArray(spec.from || [0, 2, 0])
  const restEuler = new THREE.Euler().fromArray(spec.rot || [0, 0, 0])
  const restQ = new THREE.Quaternion().setFromEuler(restEuler)
  const spinQ = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(restEuler.x + 1.1, restEuler.y - 2.2, restEuler.z + 0.8)
  )
  const finalScale = spec.scale ?? 1
  const tick = group.userData.tick

  let attached = 0 // 0..1
  let life = 0

  return {
    spec,
    group,
    get attached() {
      return attached
    },

    setProgress(p, dt) {
      const raw = (p - spec.t0) / (spec.t1 - spec.t0)
      attached = clamp(raw)

      if (attached <= 0.0005) {
        group.visible = false
        return
      }
      group.visible = true

      // Magnetic easing: a fast approach that overshoots slightly and settles.
      const e = attached
      const eased = e < 0.85 ? 1 - Math.pow(1 - e / 0.85, 2.4) : 1 + Math.sin((e - 0.85) / 0.15 * Math.PI) * 0.055

      group.position.lerpVectors(from, at, Math.min(eased, 1))
      // A touch of arc, so props swing in rather than sliding on a rail.
      group.position.y += Math.sin(Math.min(e, 1) * Math.PI) * 0.12
      group.quaternion.slerpQuaternions(spinQ, restQ, Math.min(eased, 1))
      group.scale.setScalar(finalScale * (0.22 + 0.78 * Math.min(eased, 1)))

      life += dt
      if (tick) tick(life)
    },

    dispose() {
      socket.remove(group)
    },
  }
}
