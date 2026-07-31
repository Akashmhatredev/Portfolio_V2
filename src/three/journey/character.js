import * as THREE from 'three'
import { PAL, box, sphere, capsule, cyl, torus, plane, solid, glow, softDot, damp } from './kit'
import { CLIPS, JOINTS, JI, EX_BOB, EX_LEAN, EX_SWAY, EX_TURN, EX_ROLL, makePose, applyLoad } from './poses'

/**
 * The Full Stack Developer — a stylised, jointed character built from
 * primitives rather than loaded from a file.
 *
 * Why procedural: there is no rigged model in this repo, and a hand-built rig
 * buys three things a downloaded GLTF would not. Attachment sockets can be
 * placed to the millimetre against real anatomy; the animation set is a pure
 * function of scroll, so it reverses perfectly; and the whole character costs
 * zero bytes of network transfer and cannot fail to load.
 *
 * If a rigged model IS dropped at /models/developer.glb, `gltfCharacter.js`
 * takes over the visuals and drives an AnimationMixer instead — this rig then
 * runs invisibly and keeps carrying the sockets. See adoptGltf().
 *
 * Scale: 1 unit = 1 metre. Standing height ≈ 1.81. Faces +Z.
 */

const TAU = Math.PI * 2

// Joint origins, expressed as local offsets from the parent joint.
const SKELETON = {
  hips: { parent: null, pos: [0, 0.92, 0] },
  spine: { parent: 'hips', pos: [0, 0.16, 0] },
  chest: { parent: 'spine', pos: [0, 0.22, 0] },
  neck: { parent: 'chest', pos: [0, 0.24, 0] },
  head: { parent: 'neck', pos: [0, 0.1, 0] },

  clavL: { parent: 'chest', pos: [0.185, 0.155, 0], rest: [0, 0, -0.08] },
  armL: { parent: 'clavL', pos: [0.075, -0.02, 0], rest: [0, 0, -0.06] },
  foreL: { parent: 'armL', pos: [0, -0.285, 0], rest: [-0.12, 0, 0] },
  handL: { parent: 'foreL', pos: [0, -0.26, 0] },

  clavR: { parent: 'chest', pos: [-0.185, 0.155, 0], rest: [0, 0, 0.08] },
  armR: { parent: 'clavR', pos: [-0.075, -0.02, 0], rest: [0, 0, 0.06] },
  foreR: { parent: 'armR', pos: [0, -0.285, 0], rest: [-0.12, 0, 0] },
  handR: { parent: 'foreR', pos: [0, -0.26, 0] },

  thighL: { parent: 'hips', pos: [0.112, -0.085, 0], rest: [0, 0, -0.02] },
  shinL: { parent: 'thighL', pos: [0, -0.415, 0] },
  footL: { parent: 'shinL', pos: [0, -0.39, 0] },

  thighR: { parent: 'hips', pos: [-0.112, -0.085, 0], rest: [0, 0, 0.02] },
  shinR: { parent: 'thighR', pos: [0, -0.415, 0] },
  footR: { parent: 'shinR', pos: [0, -0.39, 0] },
}

// Orbit sockets: floating rings the collected props circle in. Each spins at
// its own rate so the accumulated kit never locks into one rigid mass.
const ORBITS = {
  orbitBase: { y: 0.3, spin: 0.26 },
  orbitLow: { y: 0.8, spin: -0.34 },
  orbitMid: { y: 1.28, spin: 0.2 },
  orbitHigh: { y: 1.72, spin: -0.24 },
  orbitTop: { y: 2.05, spin: 0.3 },
  orbitWide: { y: 1.45, spin: -0.15 },
  orbitPortal: { y: 1.05, spin: 0.09 },
  halo: { y: 2.14, spin: 0.4 },
}

export function createCharacter() {
  const root = new THREE.Group() // travels the path; yaw = facing
  const body = new THREE.Group() // bob / lean / sway / roll live here
  root.add(body)

  const joints = {}
  const baseRot = {}
  const skinned = [] // meshes hidden if a GLTF takes over

  // --- skeleton ---------------------------------------------------------
  for (const name of JOINTS) {
    const spec = SKELETON[name]
    const j = new THREE.Group()
    j.name = name
    j.position.fromArray(spec.pos)
    const rest = spec.rest || [0, 0, 0]
    j.rotation.fromArray(rest)
    baseRot[name] = rest
    joints[name] = j
    ;(spec.parent ? joints[spec.parent] : body).add(j)
  }

  // --- materials --------------------------------------------------------
  const mHoodie = solid(PAL.hoodie, { rough: 0.86, metal: 0.02 })
  const mHoodieHi = solid(PAL.hoodieHi, { rough: 0.8, metal: 0.04 })
  const mDenim = solid(PAL.denim, { rough: 0.9, metal: 0.02 })
  const mSkin = solid(PAL.skin, { rough: 0.66, metal: 0 })
  const mHair = solid(PAL.hair, { rough: 0.72, metal: 0.05 })
  const mShoe = solid(PAL.shoe, { rough: 0.5, metal: 0.05 })
  const mGear = solid(PAL.surface2, { rough: 0.42, metal: 0.55 })
  const mTrim = glow(PAL.accent, 0.62)
  const mTrimSoft = glow(PAL.accentSoft, 0.2)

  const add = (parent, geometry, material, pos = [0, 0, 0], rot = [0, 0, 0], scale = null) => {
    const m = new THREE.Mesh(geometry, material)
    m.position.fromArray(pos)
    m.rotation.fromArray(rot)
    if (scale) m.scale.fromArray(scale)
    joints[parent].add(m)
    skinned.push(m)
    return m
  }

  // --- torso ------------------------------------------------------------
  add('hips', box(0.3, 0.2, 0.21), mDenim, [0, -0.03, 0])
  add('spine', cyl(0.202, 0.188, 0.23, 18), mHoodie, [0, 0.11, 0], [0, 0, 0], [1, 1, 0.76])
  add('chest', cyl(0.228, 0.206, 0.27, 18), mHoodie, [0, 0.1, 0], [0, 0, 0], [1, 1, 0.78])
  // Hood bunched behind the neck — the strongest silhouette cue at distance.
  add('chest', sphere(0.155, 16, 12), mHoodieHi, [0, 0.3, -0.075], [0.3, 0, 0], [1.18, 0.82, 1])
  add('chest', torus(0.113, 0.032, 8, 20), mHoodieHi, [0, 0.255, 0], [Math.PI / 2, 0, 0], [1, 0.78, 1])
  // Front zip + chest pocket seam, in the ember accent.
  add('chest', box(0.014, 0.26, 0.014), mTrim, [0, 0.06, 0.152])
  add('chest', box(0.075, 0.012, 0.012), mTrimSoft, [0.115, 0.12, 0.145])
  // Waist hem.
  add('spine', torus(0.19, 0.02, 6, 20), mHoodieHi, [0, 0.0, 0], [Math.PI / 2, 0, 0], [1, 0.78, 1])

  // --- head -------------------------------------------------------------
  add('neck', cyl(0.055, 0.062, 0.1, 12), mSkin, [0, 0.02, 0])
  add('head', sphere(0.152, 22, 16), mSkin, [0, 0.1, 0], [0, 0, 0], [1, 1.08, 0.96])
  add('head', sphere(0.158, 20, 14, 0, TAU, 0, Math.PI * 0.62), mHair, [0, 0.105, -0.004], [0.12, 0, 0], [1.04, 1.14, 1.02])
  add('head', sphere(0.019, 10, 8), solid('#0E0E12', { rough: 0.3 }), [0.056, 0.1, 0.136])
  add('head', sphere(0.019, 10, 8), solid('#0E0E12', { rough: 0.3 }), [-0.056, 0.1, 0.136])
  // AR brow band — the "slightly futuristic" note, kept to a whisper.
  add('head', cyl(0.159, 0.159, 0.026, 22, true, -0.62, 1.24), mTrimSoft, [0, 0.148, 0])
  // Headphones: the developer's uniform.
  add('head', torus(0.168, 0.016, 8, 26, Math.PI), mGear, [0, 0.1, 0])
  add('head', cyl(0.05, 0.05, 0.036, 14), mGear, [0.168, 0.09, 0], [0, 0, Math.PI / 2])
  add('head', cyl(0.05, 0.05, 0.036, 14), mGear, [-0.168, 0.09, 0], [0, 0, Math.PI / 2])
  add('head', sphere(0.012, 8, 6), mTrim, [0.19, 0.09, 0.028])
  add('head', sphere(0.012, 8, 6), mTrim, [-0.19, 0.09, 0.028])

  // --- arms (sleeves rolled to the forearm) ------------------------------
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? 1 : -1
    add('clav' + side, sphere(0.082, 14, 12), mHoodieHi, [0.02 * s, 0, 0])
    add('arm' + side, capsule(0.058, 0.17), mHoodie, [0, -0.14, 0])
    add('fore' + side, capsule(0.05, 0.155), mSkin, [0, -0.13, 0])
    add('fore' + side, torus(0.058, 0.022, 6, 14), mHoodie, [0, -0.03, 0], [Math.PI / 2, 0, 0])
    add('hand' + side, sphere(0.058, 12, 10), mSkin, [0, -0.055, 0.008], [0, 0, 0], [1, 1.16, 0.86])
  }
  // Smartwatch, left wrist.
  add('foreL', torus(0.054, 0.013, 6, 16), mGear, [0, -0.235, 0], [Math.PI / 2, 0, 0])
  add('foreL', box(0.036, 0.006, 0.026), mTrim, [0, -0.235, 0.05])

  // --- legs -------------------------------------------------------------
  for (const side of ['L', 'R']) {
    add('thigh' + side, capsule(0.082, 0.25), mDenim, [0, -0.205, 0])
    add('shin' + side, capsule(0.066, 0.245), mDenim, [0, -0.195, 0])
    add('foot' + side, box(0.105, 0.062, 0.24), mShoe, [0, -0.03, 0.05])
    add('foot' + side, box(0.098, 0.012, 0.226), mTrim, [0, -0.058, 0.05])
  }

  // --- contact pool: the character always stands in its own light ---------
  const pool = new THREE.Mesh(
    plane(1.7, 1.7),
    new THREE.MeshBasicMaterial({
      map: softDot('#FFD9C7', 0.18),
      color: '#FFD9C7',
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  pool.rotation.x = -Math.PI / 2
  pool.position.y = 0.012
  root.add(pool)

  // --- sockets ----------------------------------------------------------
  // Every prop the character collects lands in one of these, permanently.
  const sockets = {}
  const socket = (name, parent, pos, rot = [0, 0, 0]) => {
    const g = new THREE.Group()
    g.name = 'socket:' + name
    g.position.fromArray(pos)
    g.rotation.fromArray(rot)
    parent.add(g)
    sockets[name] = g
    return g
  }

  socket('backA', joints.chest, [0, 0.06, -0.2])
  socket('backB', joints.chest, [0.135, 0.13, -0.205], [0, 0, 0.38])
  socket('backC', joints.chest, [-0.135, 0.02, -0.205], [0, 0, -0.22])
  socket('chestBadge', joints.chest, [0.135, 0.1, 0.15])
  socket('core', joints.chest, [0, 0.07, 0.36])
  socket('shoulderL', joints.clavL, [0.03, 0.09, 0])
  socket('shoulderR', joints.clavR, [-0.03, 0.09, 0])
  socket('handL', joints.handL, [0, -0.105, 0.035])
  socket('handR', joints.handR, [0, -0.105, 0.035])
  socket('hipL', joints.hips, [0.2, -0.02, 0.03])
  socket('hipR', joints.hips, [-0.2, -0.02, 0.03])
  socket('beltL', joints.hips, [0.12, 0.06, 0.14])
  socket('beltR', joints.hips, [-0.12, 0.06, 0.14])

  // Orbit sockets ride the root, not the body, so the floating kit stays
  // readable while the torso breathes and leans underneath it.
  const orbitList = []
  for (const [name, cfg] of Object.entries(ORBITS)) {
    const g = socket(name, root, [0, cfg.y, 0])
    orbitList.push({ g, spin: cfg.spin })
  }

  // --- animation --------------------------------------------------------
  const cur = makePose()
  const acc = makePose()
  const scratch = makePose()
  const weights = { idle: 1 }
  let clock = 0
  let phase = 0 // gait cycles
  let load = 0
  let loadTarget = 0
  let gltf = null // set by adoptGltf()

  const api = {
    root,
    body,
    joints,
    sockets,
    height: 1.81,

    /** Replace the weight set. Missing clips fall to 0. */
    setWeights(next) {
      for (const k of Object.keys(weights)) if (!(k in next)) delete weights[k]
      Object.assign(weights, next)
      gltf?.setWeights(next)
    },

    /** 0..1 — how loaded down the silhouette should read. */
    setLoad(v) {
      loadTarget = v
    },

    /**
     * Hand the visuals to a loaded GLTF. The procedural rig keeps running
     * (invisibly) so every socket still has correct, animated placement.
     */
    adoptGltf(adapter) {
      gltf = adapter
      skinned.forEach((m) => (m.visible = false))
      body.add(adapter.object)
      adapter.rebindSockets?.(sockets)
    },

    update(dt, { cadence = 0 } = {}) {
      clock += dt
      phase += dt * cadence
      load = damp(load, loadTarget, 3, dt)

      // Sample every active clip and accumulate a weighted average. Because
      // clips are stateless samplers, any weight combination is valid.
      acc.fill(0)
      let total = 0
      for (const name in weights) {
        const w = weights[name]
        const clip = CLIPS[name]
        if (!clip || w <= 0.0005) continue
        scratch.fill(0)
        clip(name === 'walk' || name === 'run' ? phase : clock, scratch)
        for (let i = 0; i < acc.length; i++) acc[i] += scratch[i] * w
        total += w
      }
      if (total > 0) for (let i = 0; i < acc.length; i++) acc[i] /= total

      applyLoad(acc, load, clock)

      // Damp toward the blended target so weight changes never pop.
      const k = 1 - Math.exp(-11 * dt)
      for (let i = 0; i < cur.length; i++) cur[i] += (acc[i] - cur[i]) * k

      for (let ji = 0; ji < JOINTS.length; ji++) {
        const name = JOINTS[ji]
        const b = baseRot[name]
        const o = ji * 3
        joints[name].rotation.set(b[0] + cur[o], b[1] + cur[o + 1], b[2] + cur[o + 2])
      }

      body.position.set(cur[EX_SWAY], cur[EX_BOB], 0)
      body.rotation.set(cur[EX_LEAN], cur[EX_TURN], cur[EX_ROLL])

      // Contact pool tightens as the body lifts, so the feet stay grounded.
      const lift = Math.max(0, cur[EX_BOB])
      pool.scale.setScalar(1 - lift * 1.6)
      pool.material.opacity = 0.11 * (1 - lift * 3)

      for (const o of orbitList) o.g.rotation.y += dt * o.spin

      gltf?.update(dt)
    },

    dispose() {
      pool.material.dispose()
      gltf?.dispose?.()
    },
  }

  // Expose the joint used for "where is the character looking", so the camera
  // and beacon effects can aim at the same point.
  api.focusPoint = () => {
    const v = new THREE.Vector3()
    joints.chest.getWorldPosition(v)
    return v
  }

  return api
}

/** Ordered list of socket names, for docs and the prop registry to key against. */
export const SOCKET_NAMES = [
  'backA', 'backB', 'backC', 'chestBadge', 'core',
  'shoulderL', 'shoulderR', 'handL', 'handR',
  'hipL', 'hipR', 'beltL', 'beltR',
  ...Object.keys(ORBITS),
]
