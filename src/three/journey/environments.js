import * as THREE from 'three'
import {
  PAL, box, sphere, cyl, torus, plane, ring, octa, icosa,
  solid, glow, stroke, labelPlane, holoPanel,
  glowRing, cage, flare, moteField, radialInstances, gridTexture,
} from './kit'
import { projects, experience, architectureLayers, techGroups, achievements, pillars } from '../../data/content.js'

/**
 * Section environments.
 *
 * One set per section, built lazily the first time the character comes within
 * range and kept afterwards (rebuilding on every pass would churn the GPU for
 * no benefit). Transitions between them are handled by fog rather than fades:
 * a set recedes into the same near-black the page background uses, so there is
 * never a visible seam or pop.
 *
 * Layout rule: the camera sits front-right of the character, so mass goes
 * behind and to the left. Nothing may grow into the lane between camera and
 * character — the character is the focal point and stays unobstructed.
 *
 * Each factory returns { group, update(t, dt) }.
 */

const TAU = Math.PI * 2

/** Per-environment animated material — never shared, safe to mutate. */
const own = (color, opacity = 0.5, additive = true) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  })

const mFloor = () => solid(PAL.surface, { rough: 0.92, metal: 0.06 })
const mStruct = () => solid(PAL.surface2, { rough: 0.7, metal: 0.25 })
const mMetal = () => solid(PAL.lineStrong, { rough: 0.34, metal: 0.72 })

/**
 * The ground the character stands on: a dark disc, a hairline rim, radial
 * ticks and a faint grid. Every set gets one, which is what makes the nine
 * environments read as one continuous world.
 */
function pad(radius = 4.2, accent = PAL.accent) {
  const g = new THREE.Group()

  const disc = new THREE.Mesh(ring(0, radius, 64), mFloor())
  disc.rotation.x = -Math.PI / 2
  g.add(disc)

  g.add(glowRing(radius, 0.012, accent, 0.3))
  g.add(glowRing(radius * 0.62, 0.005, PAL.lineStrong, 0.4))

  // Radial ticks, echoing the site's plus-marks. Instanced: up to four pads are
  // in frame at once, so 24 separate meshes each would dominate the draw list.
  g.add(
    radialInstances(box(0.24, 0.004, 0.014), glow(PAL.lineStrong, 0.5), 24, radius - 0.16, {
      y: 0.006,
    })
  )

  // Concentric grid, dropping off toward the rim.
  for (let r = 1; r < radius; r += 1) {
    g.add(glowRing(r, 0.0025, PAL.line, 0.5 - r * 0.06))
  }

  return g
}

/** A soft coloured wash on the floor, for stage lighting without a real light. */
function wash(radius, color, opacity = 0.12) {
  const m = new THREE.Mesh(ring(0, radius, 48), own(color, opacity))
  m.rotation.x = -Math.PI / 2
  m.position.y = 0.004
  return m
}

/** Vertical light shaft — the volumetric cue used across every set. */
function shaft(height, radius, color, opacity = 0.07) {
  const m = new THREE.Mesh(cyl(radius * 0.35, radius, height, 20, true), own(color, opacity))
  m.position.y = height / 2
  return m
}

// ---------------------------------------------------------------------------
// 01 · HERO — modern futuristic developer workspace
// ---------------------------------------------------------------------------

function heroEnv() {
  const g = new THREE.Group()
  g.add(pad(4.6))
  g.add(wash(2.4, PAL.accent, 0.1))

  // Desk, set behind-left so the character reads against it, not through it.
  const desk = new THREE.Group()
  desk.position.set(-0.15, 0, -0.95)
  const top = new THREE.Mesh(box(2.4, 0.06, 0.85), mStruct())
  top.position.y = 0.95
  desk.add(top)
  const deskEdge = new THREE.Mesh(box(2.4, 0.008, 0.85), glow(PAL.accent, 0.16))
  deskEdge.position.set(0, 0.985, 0)
  desk.add(deskEdge)
  for (const x of [-1.1, 1.1]) {
    const leg = new THREE.Mesh(box(0.06, 0.95, 0.7), mMetal())
    leg.position.set(x, 0.475, 0)
    desk.add(leg)
  }
  // Under-desk glow — the workspace's own light source.
  const underglow = new THREE.Mesh(plane(2.2, 0.7), own(PAL.accent, 0.14))
  underglow.rotation.x = -Math.PI / 2
  underglow.position.set(0, 0.05, 0)
  desk.add(underglow)

  // Two monitors, angled inward, carrying live code lines.
  const screens = []
  const codeLines = ['const build = async () =>', 'await deploy(system)', 'SELECT * FROM ledger', 'spark.read.delta(path)', 'return { ok: true }']
  for (const [i, x] of [-0.62, 0.62].entries()) {
    const mon = new THREE.Group()
    mon.position.set(x, 1.36, -0.12)
    mon.rotation.y = i === 0 ? 0.26 : -0.26
    const bezel = new THREE.Mesh(box(1.0, 0.6, 0.03), mMetal())
    mon.add(bezel)
    const face = new THREE.Mesh(plane(0.94, 0.54), own(i === 0 ? PAL.accent : PAL.silver, 0.14))
    face.position.z = 0.02
    mon.add(face)
    // Code rows.
    for (let r = 0; r < 5; r++) {
      const lp = labelPlane(codeLines[(r + i * 2) % codeLines.length], {
        height: 0.052,
        color: r === 2 ? PAL.accent : PAL.inkDim,
        opacity: 0.85,
      })
      lp.position.set(-0.44 + lp.scale.x / 2, 0.19 - r * 0.09, 0.026)
      mon.add(lp)
    }
    const stand = new THREE.Mesh(box(0.08, 0.3, 0.08), mMetal())
    stand.position.y = -0.44
    mon.add(stand)
    g.add(mon)
    screens.push({ face, base: i === 0 ? 0.14 : 0.1 })
  }

  // Chair back, hinting at a workspace in use.
  const chair = new THREE.Group()
  chair.position.set(0.95, 0, 0.15)
  const backRest = new THREE.Mesh(box(0.5, 0.62, 0.08), mStruct())
  backRest.position.set(0, 1.0, -0.2)
  backRest.rotation.x = -0.14
  chair.add(backRest)
  const seat = new THREE.Mesh(box(0.5, 0.07, 0.48), mStruct())
  seat.position.y = 0.62
  chair.add(seat)
  const post = new THREE.Mesh(cyl(0.04, 0.05, 0.6, 10), mMetal())
  post.position.y = 0.3
  chair.add(post)
  g.add(chair)

  // Ceiling light bar — the key light, made visible.
  const bar = new THREE.Mesh(box(2.6, 0.04, 0.1), own(PAL.inkBright, 0.14))
  bar.position.set(-0.2, 3.7, -0.9)
  g.add(bar)
  const barHaze = new THREE.Mesh(plane(3.6, 2.4), own(PAL.accentSoft, 0.045))
  barHaze.position.set(-0.2, 2.5, -0.92)
  g.add(barHaze)

  // Floating glyphs — the ambient "code in the air" of the hero field.
  const glyphs = ['{ }', '</>', '=>', '[ ]', '( )', '#!'].map((s, i) => {
    const lp = labelPlane(s, { height: 0.2, color: i % 2 ? PAL.accentSoft : PAL.inkDim, opacity: 0.55 })
    const a = (i / 6) * TAU
    lp.position.set(Math.cos(a) * 2.9, 1.2 + (i % 3) * 0.7, Math.sin(a) * 2.9 - 0.5)
    g.add(lp)
    return lp
  })

  const motes = moteField(90, [9, 4.5, 9], PAL.inkDim, 0.024, 0.4)
  g.add(motes)

  return {
    group: g,
    update(t) {
      screens.forEach((s, i) => {
        s.face.material.opacity = s.base + Math.sin(t * 2.4 + i * 1.7) * 0.04
      })
      bar.material.opacity = 0.13 + Math.sin(t * 0.9) * 0.02
      glyphs.forEach((lp, i) => {
        lp.position.y += Math.sin(t * 0.7 + i) * 0.0012
        lp.rotation.y = Math.sin(t * 0.4 + i) * 0.3
      })
      motes.rotation.y = t * 0.02
    },
  }
}

// ---------------------------------------------------------------------------
// 02 · ABOUT — blueprint room with floating system diagrams
// ---------------------------------------------------------------------------

function aboutEnv() {
  const g = new THREE.Group()
  g.add(pad(4.4, PAL.silver))
  g.add(wash(2.2, PAL.silver, 0.07))

  // Blueprint walls: hairline grids standing behind the character.
  const wallSpecs = [
    [-2.9, -2.2, 0.5],
    [0.4, -3.1, 0],
    [3.1, -2.0, -0.55],
  ]
  wallSpecs.forEach(([x, z, ry], wi) => {
    const w = new THREE.Group()
    w.position.set(x, 0, z)
    w.rotation.y = ry
    const face = new THREE.Mesh(plane(2.6, 3.2), own(PAL.silver, 0.045, false))
    face.position.y = 1.9
    w.add(face)
    // Grid, as one textured plane rather than ~30 line meshes per wall.
    const grid = new THREE.Mesh(
      plane(2.6, 3.2),
      new THREE.MeshBasicMaterial({
        map: gridTexture(13, 16, PAL.silver),
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    grid.position.set(0, 1.9, 0.006)
    w.add(grid)
    const capLine = new THREE.Mesh(plane(2.62, 0.01), glow(PAL.accent, 0.5))
    capLine.position.set(0, 3.5, 0.01)
    w.add(capLine)
    const title = labelPlane(['SCHEMA', 'DATA FLOW', 'FAILURE MODES'][wi], {
      height: 0.11,
      color: PAL.accent,
      opacity: 0.85,
    })
    title.position.set(-1.24 + title.scale.x / 2, 3.32, 0.012)
    w.add(title)
    g.add(w)
  })

  // Floating system diagram: the four pillars as a node graph in mid-air.
  const diagram = new THREE.Group()
  diagram.position.set(-1.9, 1.9, 1.0)
  diagram.rotation.y = 0.5
  const nodes = pillars.map((p, i) => {
    const a = (i / pillars.length) * TAU
    const n = new THREE.Group()
    n.position.set(Math.cos(a) * 0.72, Math.sin(a) * 0.5, Math.sin(a * 2) * 0.2)
    const core = new THREE.Mesh(icosa(0.048, 1), own(PAL.accent, 0.9))
    n.add(core)
    n.add(flare(PAL.accent, 0.3, 0.35))
    const lab = labelPlane(p.title, { height: 0.072, color: PAL.ink, opacity: 0.8 })
    lab.position.set(0, -0.13, 0)
    n.add(lab)
    diagram.add(n)
    return n
  })
  const dpts = []
  nodes.forEach((n, i) => dpts.push(n.position.clone(), nodes[(i + 1) % nodes.length].position.clone()))
  diagram.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(dpts), stroke(PAL.accentSoft, 0.3)))
  g.add(diagram)

  // Drafting table with a rolled blueprint.
  const table = new THREE.Group()
  table.position.set(1.5, 0, 0.9)
  table.rotation.y = -0.4
  const surf = new THREE.Mesh(box(1.2, 0.05, 0.8), mStruct())
  surf.position.y = 0.86
  surf.rotation.x = -0.22
  table.add(surf)
  const sheet = new THREE.Mesh(plane(1.05, 0.68), own(PAL.silver, 0.12, false))
  sheet.position.set(0, 0.9, 0.01)
  sheet.rotation.x = -Math.PI / 2 - 0.22
  table.add(sheet)
  for (const x of [-0.5, 0.5]) {
    const leg = new THREE.Mesh(box(0.05, 0.86, 0.05), mMetal())
    leg.position.set(x, 0.43, 0)
    table.add(leg)
  }
  g.add(table)

  g.add(shaft(4.2, 1.5, PAL.silver, 0.035))
  const motes = moteField(70, [8, 4, 8], PAL.silver, 0.022, 0.35)
  g.add(motes)

  return {
    group: g,
    update(t) {
      diagram.rotation.y = 0.5 + Math.sin(t * 0.18) * 0.3
      diagram.position.y = 1.9 + Math.sin(t * 0.7) * 0.05
      nodes.forEach((n, i) => {
        const p = 0.6 + Math.sin(t * 2.2 + i * 1.5) * 0.4
        n.children[0].material.opacity = 0.5 + p * 0.5
        n.children[1].scale.setScalar(0.24 + p * 0.12)
      })
      motes.rotation.y = -t * 0.015
    },
  }
}

// ---------------------------------------------------------------------------
// 03 · EXPERIENCE — career timeline corridor
// ---------------------------------------------------------------------------

function experienceEnv() {
  const g = new THREE.Group()
  g.add(pad(4.0))
  g.add(wash(2.2, PAL.accent, 0.08))

  // Pillars marching along the path — one instanced draw for all of them.
  const COUNT = 18
  const posts = new THREE.InstancedMesh(box(0.16, 3.0, 0.16), mStruct(), COUNT)
  const caps = new THREE.InstancedMesh(box(0.2, 0.03, 0.2), glow(PAL.accent, 0.4), COUNT)
  const m4 = new THREE.Matrix4()
  for (let i = 0; i < COUNT; i++) {
    const side = i % 2 === 0 ? 1 : -1
    const step = Math.floor(i / 2)
    const z = -5.5 + step * 1.4
    m4.makeTranslation(side * 3.3, 1.5, z)
    posts.setMatrixAt(i, m4)
    m4.makeTranslation(side * 3.3, 3.03, z)
    caps.setMatrixAt(i, m4)
  }
  g.add(posts, caps)

  // Overhead beams tying the corridor together.
  for (let i = 0; i < 5; i++) {
    const beam = new THREE.Mesh(box(6.8, 0.07, 0.1), mMetal())
    beam.position.set(0, 3.05, -4.6 + i * 2.4)
    g.add(beam)
  }

  // Light rails, low on both sides — the corridor's only real light.
  const rails = [1, -1].map((s) => {
    const r = new THREE.Mesh(box(0.05, 0.05, 13), own(PAL.accent, 0.4))
    r.position.set(s * 3.15, 0.12, 0)
    g.add(r)
    return r
  })

  // Role plates: the actual career, mounted along the wall line.
  const plates = experience.map((job, i) => {
    const p = holoPanel(1.5, 0.72, {
      color: i === 0 ? PAL.accent : PAL.inkDim,
      fill: 0.09,
      title: job.role,
      rows: [job.company, job.period],
    })
    p.position.set(-3.05, 1.85, -3.2 + i * 3.0)
    p.rotation.y = Math.PI / 2
    g.add(p)
    return p
  })

  // A ribbon of progress running the length of the corridor.
  const ribbon = new THREE.Mesh(plane(0.07, 13), own(PAL.accentSoft, 0.1))
  ribbon.rotation.x = -Math.PI / 2
  ribbon.position.set(0, 0.008, 0)
  g.add(ribbon)

  // Travelling pulses along the ribbon.
  const pulses = [0, 1, 2].map(() => {
    const p = new THREE.Mesh(plane(0.12, 1.1), own(PAL.accent, 0.34))
    p.rotation.x = -Math.PI / 2
    p.position.y = 0.012
    g.add(p)
    return p
  })

  const motes = moteField(60, [8, 3.5, 12], PAL.inkDim, 0.02, 0.3)
  g.add(motes)

  return {
    group: g,
    update(t) {
      rails.forEach((r, i) => {
        r.material.opacity = 0.28 + Math.sin(t * 1.4 + i * 2) * 0.14
      })
      plates.forEach((p, i) => {
        p.position.x = -3.05 + Math.sin(t * 0.8 + i) * 0.03
      })
      pulses.forEach((p, i) => {
        const k = ((t * 0.22 + i / 3) % 1)
        p.position.z = -6.5 + k * 13
        p.material.opacity = 0.34 * Math.sin(k * Math.PI)
      })
      motes.rotation.y = t * 0.01
    },
  }
}

// ---------------------------------------------------------------------------
// 04 · PROJECTS — interactive project laboratory
// ---------------------------------------------------------------------------

function projectsEnv() {
  const g = new THREE.Group()
  g.add(pad(4.8))
  g.add(wash(2.4, PAL.accent, 0.09))

  // Four pedestals, one per shipped platform, arranged in an arc behind.
  const stations = projects.map((p, i) => {
    const a = -0.55 + (i / (projects.length - 1)) * 2.4 + Math.PI * 0.5
    const R = 3.5
    const s = new THREE.Group()
    s.position.set(Math.cos(a) * R, 0, -Math.abs(Math.sin(a)) * R * 0.5 - 1.4)

    const base = new THREE.Mesh(cyl(0.42, 0.5, 0.7, 18), mStruct())
    base.position.y = 0.35
    s.add(base)
    const lip = new THREE.Mesh(torus(0.43, 0.02, 6, 24), own(p.color, 0.6))
    lip.position.y = 0.7
    lip.rotation.x = Math.PI / 2
    s.add(lip)

    // Containment tube.
    const tube = new THREE.Mesh(cyl(0.36, 0.36, 1.5, 22, true), own(p.color, 0.07))
    tube.position.y = 1.5
    s.add(tube)

    // The project itself, suspended and turning.
    const artifact = new THREE.Group()
    artifact.position.y = 1.5
    artifact.add(new THREE.Mesh(octa(0.24, 1), own(p.color, 0.85)))
    artifact.add(cage(0.42, p.color, 0.5))
    artifact.add(flare(p.color, 0.9, 0.3))
    s.add(artifact)

    const card = holoPanel(1.0, 0.5, { color: p.color, fill: 0.1, title: p.name, rows: [p.category] })
    card.position.set(0, 2.5, 0)
    card.rotation.y = -a + Math.PI / 2
    s.add(card)

    g.add(s)
    return { artifact, lip, card, color: p.color }
  })

  // Overhead truss — the lab's ceiling.
  for (const x of [-2.6, 2.6]) {
    const rail = new THREE.Mesh(box(0.08, 0.08, 8), mMetal())
    rail.position.set(x, 3.6, -1)
    g.add(rail)
  }
  for (let i = 0; i < 4; i++) {
    const cross = new THREE.Mesh(box(5.3, 0.06, 0.06), mMetal())
    cross.position.set(0, 3.6, -4 + i * 2)
    g.add(cross)
  }

  g.add(shaft(3.6, 1.6, PAL.accent, 0.04))
  const motes = moteField(80, [10, 4, 10], PAL.inkDim, 0.022, 0.35)
  g.add(motes)

  return {
    group: g,
    update(t) {
      stations.forEach((s, i) => {
        s.artifact.rotation.y = t * (0.4 + i * 0.08)
        s.artifact.rotation.x = Math.sin(t * 0.6 + i) * 0.2
        s.artifact.position.y = 1.5 + Math.sin(t * 0.9 + i * 1.3) * 0.08
        s.lip.material.opacity = 0.4 + Math.sin(t * 2 + i * 1.6) * 0.2
        s.card.position.y = 2.5 + Math.sin(t * 0.7 + i) * 0.04
      })
      motes.rotation.y = -t * 0.018
    },
  }
}

// ---------------------------------------------------------------------------
// 05 · DATA — living ETL pipeline
// ---------------------------------------------------------------------------

function dataEnv() {
  const g = new THREE.Group()
  g.add(pad(4.2, PAL.gold))
  g.add(wash(2.2, PAL.gold, 0.07))

  const tiers = [
    { name: 'BRONZE', color: PAL.bronze, y: 1.5, x: 2.1 },
    { name: 'SILVER', color: PAL.silver, y: 2.4, x: 2.1 },
    { name: 'GOLD', color: PAL.gold, y: 3.3, x: 2.1 },
  ]

  // Three pipes running the length of the set, one per medallion layer.
  const streams = tiers.map((tier, i) => {
    const grp = new THREE.Group()

    const pipe = new THREE.Mesh(cyl(0.12, 0.12, 12, 14, true), own(tier.color, 0.16))
    pipe.rotation.x = Math.PI / 2
    pipe.position.set(tier.x, tier.y, 0)
    grp.add(pipe)

    // Support collars.
    for (let k = 0; k < 3; k++) {
      const collar = new THREE.Mesh(torus(0.15, 0.022, 6, 18), mMetal())
      collar.position.set(tier.x, tier.y, -4.5 + k * 4.5)
      grp.add(collar)
    }

    // Tank at the near end, where the layer lands.
    const tank = new THREE.Mesh(cyl(0.5, 0.5, 0.8, 20), mStruct())
    tank.position.set(tier.x + 0.9, tier.y, 4.6)
    grp.add(tank)
    const tankGlow = new THREE.Mesh(cyl(0.52, 0.52, 0.82, 20, true), own(tier.color, 0.22))
    tankGlow.position.copy(tank.position)
    grp.add(tankGlow)

    const lab = labelPlane(tier.name, { height: 0.15, color: tier.color, opacity: 0.9 })
    lab.position.set(tier.x + 0.9, tier.y + 0.62, 4.6)
    grp.add(lab)

    // Flowing packets inside the pipe.
    const COUNT = 26
    const pos = new Float32Array(COUNT * 3)
    const geom = new THREE.BufferGeometry()
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const pts = new THREE.Points(
      geom,
      new THREE.PointsMaterial({
        size: 0.09,
        color: tier.color,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    )
    grp.add(pts)
    g.add(grp)
    return { tier, pos, geom, tankGlow, offset: i * 0.33, COUNT }
  })

  // Medallion arch overhead — the pipeline's gate.
  const arch = new THREE.Mesh(torus(2.4, 0.06, 8, 40, Math.PI), mMetal())
  arch.position.set(1.1, 0, -3.4)
  arch.rotation.y = 0.1
  g.add(arch)
  const archGlow = new THREE.Mesh(torus(2.4, 0.02, 6, 40, Math.PI), own(PAL.gold, 0.4))
  archGlow.position.copy(arch.position)
  archGlow.rotation.copy(arch.rotation)
  g.add(archGlow)

  // Falling raw records — the "raw signal" the section describes.
  const rain = moteField(140, [7, 6, 7], PAL.bronze, 0.026, 0.5)
  rain.position.set(1.4, 0, -0.8)
  g.add(rain)
  const rainY = rain.geometry.attributes.position.array

  return {
    group: g,
    update(t, dt) {
      streams.forEach((s) => {
        for (let i = 0; i < s.COUNT; i++) {
          const k = ((t * 0.34 + s.offset + i / s.COUNT) % 1)
          s.pos[i * 3] = s.tier.x
          s.pos[i * 3 + 1] = s.tier.y
          s.pos[i * 3 + 2] = -6 + k * 12
        }
        s.geom.attributes.position.needsUpdate = true
        s.tankGlow.material.opacity = 0.16 + Math.sin(t * 2 + s.offset * 6) * 0.08
      })
      archGlow.material.opacity = 0.28 + Math.sin(t * 1.2) * 0.12

      // Rain falls and recycles.
      for (let i = 1; i < rainY.length; i += 3) {
        rainY[i] -= dt * (0.7 + (i % 7) * 0.12)
        if (rainY[i] < 0) rainY[i] += 6
      }
      rain.geometry.attributes.position.needsUpdate = true
    },
  }
}

// ---------------------------------------------------------------------------
// 06 · ARCHITECTURE — floating system architecture space
// ---------------------------------------------------------------------------

function architectureEnv() {
  const g = new THREE.Group()
  g.add(pad(4.0))
  g.add(wash(2.2, PAL.accentSoft, 0.08))

  // The stack, exploded in mid-air behind the character — the same six layers
  // the CSS-3D explorer shows, at world scale.
  const stack = new THREE.Group()
  stack.position.set(-2.6, 0.9, -1.6)
  stack.rotation.y = 0.42
  const layers = architectureLayers.map((l, i) => {
    const layer = new THREE.Group()
    layer.position.y = i * 0.52
    const slabM = new THREE.Mesh(box(2.4, 0.05, 1.5), own(l.color, 0.1, false))
    layer.add(slabM)
    const edge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(2.4, 0.05, 1.5)),
      stroke(l.color, 0.55)
    )
    layer.add(edge)
    const lab = labelPlane(l.label, { height: 0.13, color: l.color, opacity: 0.9 })
    lab.position.set(-1.2 + lab.scale.x / 2, 0.14, 0.78)
    layer.add(lab)
    // Vertical struts to the layer above.
    if (i < architectureLayers.length - 1) {
      for (const [x, z] of [[-1.05, -0.6], [1.05, -0.6], [-1.05, 0.6], [1.05, 0.6]]) {
        const strut = new THREE.Mesh(box(0.02, 0.52, 0.02), own(PAL.lineStrong, 0.5))
        strut.position.set(x, 0.26, z)
        layer.add(strut)
      }
    }
    stack.add(layer)
    return { layer, slab: slabM }
  })
  g.add(stack)

  // Request path: a packet travelling top-to-bottom through the stack.
  const packet = new THREE.Mesh(icosa(0.07, 1), own(PAL.accent, 1))
  stack.add(packet)
  const packetGlow = flare(PAL.accent, 0.5, 0.5)
  stack.add(packetGlow)

  // Service cloud drifting to the right, above the character's head height.
  const cloudG = new THREE.Group()
  cloudG.position.set(2.4, 2.6, -0.8)
  const svcNodes = []
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU
    const n = new THREE.Mesh(sphere(0.05, 10, 8), own(PAL.silver, 0.8))
    n.position.set(Math.cos(a) * (0.6 + (i % 3) * 0.22), Math.sin(a * 1.7) * 0.4, Math.sin(a) * (0.6 + (i % 2) * 0.3))
    cloudG.add(n)
    svcNodes.push(n)
  }
  const cpts = []
  svcNodes.forEach((n, i) => cpts.push(n.position.clone(), svcNodes[(i + 3) % svcNodes.length].position.clone()))
  cloudG.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(cpts), stroke(PAL.silver, 0.24)))
  g.add(cloudG)

  g.add(shaft(5.0, 1.4, PAL.accentSoft, 0.03))
  const motes = moteField(70, [9, 5, 9], PAL.inkDim, 0.02, 0.3)
  g.add(motes)

  return {
    group: g,
    update(t) {
      stack.rotation.y = 0.42 + Math.sin(t * 0.14) * 0.16
      layers.forEach(({ layer, slab }, i) => {
        layer.position.y = i * 0.52 + Math.sin(t * 0.8 + i * 0.6) * 0.02
        slab.material.opacity = 0.07 + Math.sin(t * 1.5 - i * 0.8) * 0.04
      })
      // Packet descends the stack, then loops.
      const k = (t * 0.22) % 1
      const y = (layers.length - 1) * 0.52 * (1 - k)
      packet.position.set(Math.sin(k * 8) * 0.5, y, Math.cos(k * 6) * 0.3)
      packetGlow.position.copy(packet.position)
      packetGlow.scale.setScalar(0.4 + Math.sin(t * 5) * 0.08)

      cloudG.rotation.y = t * 0.16
      svcNodes.forEach((n, i) => {
        n.material.opacity = 0.4 + (Math.sin(t * 2.4 + i * 1.1) * 0.5 + 0.5) * 0.6
      })
      motes.rotation.y = t * 0.012
    },
  }
}

// ---------------------------------------------------------------------------
// 07 · TECH STACK — technology orbit chamber
// ---------------------------------------------------------------------------

function stackEnv() {
  const g = new THREE.Group()
  g.add(pad(4.4))
  g.add(wash(2.4, PAL.accent, 0.08))

  // Three great tilted rings, each carrying one stack group's technologies.
  const ringGroups = techGroups.slice(0, 3).map((grp, i) => {
    const holder = new THREE.Group()
    holder.position.y = 2.0
    holder.rotation.set(0.5 + i * 0.42, i * 1.1, i * 0.3)

    const R = 3.0 + i * 0.55
    const band = new THREE.Mesh(ring(R - 0.014, R + 0.014, 128), own(grp.accent, 0.3))
    holder.add(band)

    grp.items.slice(0, 4).forEach((item, k) => {
      const a = (k / Math.min(grp.items.length, 4)) * TAU
      const chip = new THREE.Group()
      chip.position.set(Math.cos(a) * R, Math.sin(a) * R, 0)
      const face = new THREE.Mesh(plane(0.62, 0.18), own(grp.accent, 0.14, false))
      chip.add(face)
      chip.add(labelPlane(item, { height: 0.09, color: PAL.inkBright, opacity: 0.9 }))
      const dot = new THREE.Mesh(sphere(0.022, 8, 6), own(grp.accent, 0.9))
      dot.position.set(-0.34, 0, 0)
      chip.add(dot)
      holder.add(chip)
    })

    g.add(holder)
    return { holder, band, speed: 0.28 + i * 0.16, dir: i % 2 ? -1 : 1 }
  })

  // Central column the rings appear to orbit.
  const column = new THREE.Mesh(cyl(0.1, 0.14, 4.4, 16), mStruct())
  column.position.y = 2.2
  g.add(column)
  const columnGlow = new THREE.Mesh(cyl(0.13, 0.17, 4.4, 16, true), own(PAL.accent, 0.16))
  columnGlow.position.y = 2.2
  g.add(columnGlow)
  const crown = new THREE.Mesh(octa(0.2, 1), own(PAL.accent, 0.9))
  crown.position.y = 4.55
  g.add(crown)
  const crownFlare = flare(PAL.accent, 1.2, 0.35)
  crownFlare.position.y = 4.55
  g.add(crownFlare)

  const motes = moteField(90, [10, 6, 10], PAL.inkDim, 0.02, 0.3)
  g.add(motes)

  return {
    group: g,
    update(t, dt) {
      ringGroups.forEach((r) => {
        // Euler order is XYZ, so z is applied first — incrementing it spins the
        // ring in its own plane rather than tumbling the whole holder.
        r.holder.rotation.z += r.speed * r.dir * dt
        r.band.material.opacity = 0.2 + Math.sin(t * 1.1 + r.speed * 20) * 0.1
      })
      crown.rotation.set(t * 0.5, t * 0.7, 0)
      crownFlare.scale.setScalar(1.1 + Math.sin(t * 2) * 0.14)
      columnGlow.material.opacity = 0.12 + Math.sin(t * 1.6) * 0.05
      motes.rotation.y = -t * 0.02
    },
  }
}

// ---------------------------------------------------------------------------
// 08 · ACHIEVEMENTS — achievement summit platform
// ---------------------------------------------------------------------------

function achievementsEnv() {
  const g = new THREE.Group()
  g.add(pad(3.6, PAL.gold))
  g.add(wash(2.0, PAL.gold, 0.1))

  // Stepped summit rising behind the character.
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(cyl(3.0 - i * 0.55, 3.2 - i * 0.55, 0.18, 40), mStruct())
    step.position.set(0, -0.1 - i * 0.18, 0)
    g.add(step)
    const stepRim = glowRing(3.0 - i * 0.55, 0.008, PAL.gold, 0.28 - i * 0.06)
    stepRim.position.y = -0.01 - i * 0.18
    g.add(stepRim)
  }

  // Four monoliths carrying the real numbers.
  const monoliths = achievements.map((a, i) => {
    const m = new THREE.Group()
    const ang = -0.9 + (i / (achievements.length - 1)) * 1.8
    m.position.set(Math.sin(ang) * 3.0, 0, -Math.cos(ang) * 3.0)
    m.rotation.y = -ang

    const stoneH = 2.2 + (i % 2) * 0.5
    const stone = new THREE.Mesh(box(0.95, stoneH, 0.16), mStruct())
    stone.position.y = stoneH / 2
    m.add(stone)
    const edge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.95, stoneH, 0.16)),
      stroke(PAL.gold, 0.4)
    )
    edge.position.y = stoneH / 2
    m.add(edge)

    // A vertical light seam up the face, instead of a number.
    const seam = new THREE.Mesh(plane(0.05, stoneH * 0.62), own(PAL.gold, 0.35))
    seam.position.set(0, stoneH * 0.58, 0.1)
    m.add(seam)

    const base = new THREE.Mesh(plane(0.95, 0.012), own(PAL.gold, 0.7))
    base.position.set(0, 0.04, 0.1)
    m.add(base)

    g.add(m)
    return { m, seam, base }
  })

  // Star field above the summit — instanced, twinkling as a group.
  const STARS = 60
  const stars = new THREE.InstancedMesh(octa(0.045, 0), glow(PAL.gold, 0.65), STARS)
  // Hoisted scratch objects — this loop runs 60×/frame and must not allocate.
  const m4 = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const sv = new THREE.Vector3(1, 1, 1)
  const sp = new THREE.Vector3()
  const upAxis = new THREE.Vector3(0, 1, 0)
  const seeds = []
  for (let i = 0; i < STARS; i++) {
    const a = Math.random() * TAU
    const r = 1.5 + Math.random() * 4
    seeds.push({ a, r, y: 3.2 + Math.random() * 3, s: 0.4 + Math.random() * 0.9, ph: Math.random() * TAU })
  }
  g.add(stars)

  const beam = shaft(7, 2.0, PAL.gold, 0.045)
  g.add(beam)
  const motes = moteField(70, [8, 6, 8], PAL.gold, 0.022, 0.3)
  g.add(motes)

  return {
    group: g,
    update(t) {
      monoliths.forEach((o, i) => {
        o.base.material.opacity = 0.45 + Math.sin(t * 1.7 + i * 1.4) * 0.25
        o.seam.material.opacity = 0.2 + Math.sin(t * 1.1 - i * 0.9) * 0.14
      })
      for (let i = 0; i < STARS; i++) {
        const s = seeds[i]
        const tw = 0.5 + Math.sin(t * 2 + s.ph) * 0.5
        const a = s.a + t * 0.03
        q.setFromAxisAngle(upAxis, t * 0.4 + s.ph)
        sv.setScalar(s.s * (0.7 + tw * 0.6))
        sp.set(Math.cos(a) * s.r, s.y + Math.sin(t * 0.5 + s.ph) * 0.12, Math.sin(a) * s.r)
        m4.compose(sp, q, sv)
        stars.setMatrixAt(i, m4)
      }
      stars.instanceMatrix.needsUpdate = true
      motes.rotation.y = t * 0.014
    },
  }
}

// ---------------------------------------------------------------------------
// 09 · CONTACT — futuristic communication hub
// ---------------------------------------------------------------------------

function contactEnv() {
  const g = new THREE.Group()
  g.add(pad(4.6))
  g.add(wash(2.6, PAL.accent, 0.12))

  // The gate: two concentric rings standing upright behind the character.
  const gate = new THREE.Group()
  gate.position.set(-0.4, 2.4, -2.8)
  const gOuter = new THREE.Mesh(torus(2.1, 0.07, 10, 60), mMetal())
  gate.add(gOuter)
  const gGlow = new THREE.Mesh(torus(2.1, 0.025, 6, 60), own(PAL.accent, 0.55))
  gate.add(gGlow)
  const gInner = new THREE.Mesh(torus(1.72, 0.03, 6, 60), own(PAL.accentSoft, 0.35))
  gate.add(gInner)
  const membrane = new THREE.Mesh(ring(0, 1.7, 60), own(PAL.accent, 0.06))
  gate.add(membrane)
  // Gate segments.
  const segs = []
  for (let i = 0; i < 8; i++) {
    const s = new THREE.Mesh(box(0.16, 0.3, 0.16), mStruct())
    const a = (i / 8) * TAU
    s.position.set(Math.cos(a) * 2.1, Math.sin(a) * 2.1, 0)
    s.rotation.z = a
    gate.add(s)
    segs.push(s)
  }
  g.add(gate)

  // Uplink dish, angled skyward on the far side.
  const dishG = new THREE.Group()
  dishG.position.set(3.2, 1.2, -1.6)
  dishG.rotation.set(-0.6, -0.5, 0)
  const dish = new THREE.Mesh(sphere(0.9, 26, 14, 0, TAU, 0, Math.PI * 0.4), mStruct())
  dish.rotation.x = Math.PI
  dishG.add(dish)
  const dishFace = new THREE.Mesh(ring(0.1, 0.86, 32), own(PAL.accentSoft, 0.14))
  dishFace.position.y = -0.24
  dishFace.rotation.x = -Math.PI / 2
  dishG.add(dishFace)
  const feed = new THREE.Mesh(sphere(0.07, 10, 8), own(PAL.accent, 1))
  feed.position.y = -0.55
  dishG.add(feed)
  g.add(dishG)
  const mast = new THREE.Mesh(cyl(0.07, 0.09, 1.2, 12), mMetal())
  mast.position.set(3.2, 0.6, -1.6)
  g.add(mast)

  // Signal arcs launching from the dish.
  const arcs = [0, 1, 2].map((i) => {
    const a = new THREE.Mesh(torus(1.1 + i * 0.5, 0.012, 5, 40, Math.PI * 0.55), own(PAL.accent, 0.4))
    a.position.set(3.2, 1.3, -1.6)
    a.rotation.set(-0.6, -0.5, 1.2)
    g.add(a)
    return a
  })

  // Beacon pylons ringing the pad, pulsing in sequence.
  const pylons = []
  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * TAU
    const p = new THREE.Group()
    p.position.set(Math.cos(ang) * 4.3, 0, Math.sin(ang) * 4.3)
    const post = new THREE.Mesh(box(0.08, 1.5, 0.08), mStruct())
    post.position.y = 0.75
    p.add(post)
    const lamp = new THREE.Mesh(sphere(0.06, 10, 8), own(PAL.accent, 0.9))
    lamp.position.y = 1.58
    p.add(lamp)
    g.add(p)
    pylons.push(lamp)
  }

  // Rising data motes — messages leaving the hub.
  const rise = moteField(120, [9, 5, 9], PAL.accentSoft, 0.024, 0.5)
  g.add(rise)
  const riseArr = rise.geometry.attributes.position.array

  g.add(shaft(6.5, 2.2, PAL.accent, 0.05))

  return {
    group: g,
    update(t, dt) {
      gate.rotation.z = t * 0.05
      gGlow.material.opacity = 0.4 + Math.sin(t * 1.3) * 0.18
      gInner.material.opacity = 0.24 + Math.sin(t * 1.9 + 1) * 0.12
      membrane.material.opacity = 0.04 + Math.sin(t * 0.8) * 0.025
      segs.forEach((s, i) => {
        s.scale.setScalar(1 + Math.sin(t * 2.2 + i * 0.8) * 0.12)
      })
      feed.material.opacity = 0.4 + (Math.sin(t * 4) * 0.5 + 0.5) * 0.6
      arcs.forEach((a, i) => {
        const k = (t * 0.5 + i / 3) % 1
        a.scale.setScalar(0.6 + k * 1.6)
        a.material.opacity = 0.45 * (1 - k)
      })
      pylons.forEach((l, i) => {
        l.material.opacity = 0.2 + (Math.sin(t * 2.4 - i * 0.62) * 0.5 + 0.5) * 0.8
      })
      for (let i = 1; i < riseArr.length; i += 3) {
        riseArr[i] += dt * (0.5 + (i % 5) * 0.14)
        if (riseArr[i] > 5) riseArr[i] -= 5
      }
      rise.geometry.attributes.position.needsUpdate = true
    },
  }
}

// ---------------------------------------------------------------------------

export const ENVIRONMENTS = {
  hero: heroEnv,
  about: aboutEnv,
  experience: experienceEnv,
  projects: projectsEnv,
  data: dataEnv,
  architecture: architectureEnv,
  stack: stackEnv,
  achievements: achievementsEnv,
  contact: contactEnv,
}
