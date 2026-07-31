/**
 * Animation clips for the developer character.
 *
 * Every clip is a pure function of time that writes joint rotations into a flat
 * Float32Array pose buffer. That matters for two reasons:
 *
 *   1. Clips are *sampled*, never *played*. Nothing holds state, so the
 *      animator can blend any number of them at arbitrary weights and the
 *      result is stable whether the user scrolls down, up, or flicks around.
 *   2. Reversing the scroll reverses the motion for free — there is no timeline
 *      to rewind.
 *
 * Rotation convention (character faces +Z):
 *   rx > 0  swings a downward-pointing limb BACKWARD (−Z)
 *   rx < 0  swings it FORWARD (+Z)
 *   rz < 0  raises the LEFT arm outward, rz > 0 raises the RIGHT arm outward
 *
 * All values are deltas from the rest pose baked into the rig at build time.
 */

export const JOINTS = [
  'hips', 'spine', 'chest', 'neck', 'head',
  'clavL', 'armL', 'foreL', 'handL',
  'clavR', 'armR', 'foreR', 'handR',
  'thighL', 'shinL', 'footL',
  'thighR', 'shinR', 'footR',
]

export const JI = {}
JOINTS.forEach((n, i) => (JI[n] = i))

export const NJ = JOINTS.length

// Root-level extras, appended after the joint block.
export const EX_BOB = NJ * 3 // vertical bounce, world units
export const EX_LEAN = NJ * 3 + 1 // whole-body pitch
export const EX_SWAY = NJ * 3 + 2 // lateral weight shift, world units
export const EX_TURN = NJ * 3 + 3 // extra yaw on top of facing
export const EX_ROLL = NJ * 3 + 4 // whole-body roll
export const POSE_SIZE = NJ * 3 + 5

export const makePose = () => new Float32Array(POSE_SIZE)

/** Write absolute rotation deltas for one joint. */
function set(p, j, rx = 0, ry = 0, rz = 0) {
  const i = JI[j] * 3
  p[i] = rx
  p[i + 1] = ry
  p[i + 2] = rz
}

/** Write the same pose to a left/right pair, mirroring ry and rz. */
function pair(p, base, rx = 0, ry = 0, rz = 0) {
  set(p, base + 'L', rx, ry, rz)
  set(p, base + 'R', rx, -ry, -rz)
}

const TAU = Math.PI * 2
const sin = Math.sin
const cos = Math.cos
const max = Math.max
const abs = Math.abs

// ---------------------------------------------------------------------------
// Clips
// ---------------------------------------------------------------------------

/**
 * Idle — breathing, a slow weight shift between hips, and an occasional glance.
 * The baseline every other clip blends over.
 */
function idle(t, p) {
  const breath = sin(t * 1.25)
  const shift = sin(t * 0.31)
  const glance = sin(t * 0.42) * sin(t * 0.17 + 1.1)

  p[EX_BOB] = breath * 0.012
  p[EX_SWAY] = shift * 0.022
  p[EX_LEAN] = -0.02
  p[EX_ROLL] = shift * 0.014

  set(p, 'hips', breath * 0.008, shift * 0.07, -shift * 0.03)
  set(p, 'spine', breath * 0.022, -shift * 0.03, 0)
  set(p, 'chest', -breath * 0.016, shift * 0.05, 0)
  set(p, 'neck', -breath * 0.01, glance * 0.12, 0)
  set(p, 'head', sin(t * 0.7) * 0.04, glance * 0.26, sin(t * 0.53) * 0.03)

  // Arms hang, with just enough life that they never look pinned.
  pair(p, 'clav', 0, 0, sin(t * 0.9) * 0.02 - 0.02)
  pair(p, 'arm', sin(t * 1.1) * 0.03, 0, -0.03)
  pair(p, 'fore', -0.22 + sin(t * 1.1 + 0.6) * 0.035, 0, 0)
  pair(p, 'hand', 0, 0, sin(t * 0.8) * 0.05)

  // Weight on alternating legs.
  set(p, 'thighL', 0.02, 0, -max(0, shift) * 0.04)
  set(p, 'thighR', 0.02, 0, max(0, -shift) * 0.04)
  set(p, 'shinL', max(0, -shift) * 0.1, 0, 0)
  set(p, 'shinR', max(0, shift) * 0.1, 0, 0)
  pair(p, 'foot', -0.02)
}

/** Shared gait generator — walk and run differ only in gain. */
function gait(ph, p, g) {
  const s = sin(ph)
  const c = cos(ph)

  p[EX_BOB] = (1 - abs(c)) * 0.028 * g.bob
  p[EX_LEAN] = g.lean
  p[EX_SWAY] = s * 0.02
  p[EX_ROLL] = -s * 0.03 * g.bob

  set(p, 'hips', 0.02, s * 0.1, -s * 0.03)
  set(p, 'spine', g.lean * 0.4, -s * 0.07, 0)
  set(p, 'chest', -0.02, -s * 0.14, 0)
  set(p, 'neck', -g.lean * 0.5, 0, 0)
  set(p, 'head', -g.lean * 0.35, -s * 0.05, 0)

  // Legs: thigh drives the stride, shin trails to bend the knee backward.
  set(p, 'thighL', -s * 0.62 * g.stride, 0, -0.03)
  set(p, 'thighR', s * 0.62 * g.stride, 0, 0.03)
  set(p, 'shinL', max(0, sin(ph + 1.35)) * 0.95 * g.knee, 0, 0)
  set(p, 'shinR', max(0, sin(ph + 1.35 + Math.PI)) * 0.95 * g.knee, 0, 0)
  set(p, 'footL', 0.1 + sin(ph + 0.5) * 0.26 * g.stride, 0, 0)
  set(p, 'footR', 0.1 + sin(ph + 0.5 + Math.PI) * 0.26 * g.stride, 0, 0)

  // Arms counter-swing against the legs.
  set(p, 'clavL', 0, 0, -0.05)
  set(p, 'clavR', 0, 0, 0.05)
  set(p, 'armL', s * 0.5 * g.swing, 0, -0.05)
  set(p, 'armR', -s * 0.5 * g.swing, 0, 0.05)
  set(p, 'foreL', g.elbow - max(0, s) * 0.3, 0, 0)
  set(p, 'foreR', g.elbow - max(0, -s) * 0.3, 0, 0)
  pair(p, 'hand', 0, 0, 0.06)
}

const WALK_GAIN = { stride: 1, knee: 1, swing: 1, bob: 1, lean: -0.07, elbow: -0.34 }
const RUN_GAIN = { stride: 1.5, knee: 1.35, swing: 1.7, bob: 2.1, lean: -0.26, elbow: -1.05 }

const walk = (t, p) => gait(t * TAU, p, WALK_GAIN)
const run = (t, p) => gait(t * TAU, p, RUN_GAIN)

/** Looking around — head sweeps the space, hand shading the brow. */
function look(t, p) {
  const sweep = sin(t * 0.55)
  idle(t * 0.5, p) // keep the body breathing underneath
  set(p, 'chest', -0.02, sweep * 0.24, 0)
  set(p, 'neck', -0.06, sweep * 0.3, 0)
  set(p, 'head', -0.08 + sin(t * 0.9) * 0.05, sweep * 0.62, sweep * 0.05)
  set(p, 'clavR', 0, 0, 0.46)
  set(p, 'armR', -1.32, -0.2, 0.1)
  set(p, 'foreR', -1.68, 0, 0)
  set(p, 'handR', -0.2, 0, 0.3)
  p[EX_TURN] = sweep * 0.12
}

/** Typing — hands forward at keyboard height, fingers rippling. */
function type(t, p) {
  const tap = t * 9.5
  p[EX_BOB] = -0.045 + sin(t * 1.6) * 0.006
  p[EX_LEAN] = -0.13

  set(p, 'hips', 0.06, 0, 0)
  set(p, 'spine', -0.07, 0, 0)
  set(p, 'chest', -0.05, 0, 0)
  set(p, 'neck', -0.16, sin(t * 0.6) * 0.04, 0)
  set(p, 'head', -0.2, sin(t * 0.6) * 0.06, 0)

  set(p, 'clavL', 0.04, 0, -0.34)
  set(p, 'clavR', 0.04, 0, 0.34)
  set(p, 'armL', -1.12 + sin(tap * 0.35) * 0.03, 0, -0.16)
  set(p, 'armR', -1.12 + sin(tap * 0.35 + 1.4) * 0.03, 0, 0.16)
  set(p, 'foreL', -0.52, 0.18, 0)
  set(p, 'foreR', -0.52, -0.18, 0)
  set(p, 'handL', -0.24 + sin(tap) * 0.2, 0, 0.1)
  set(p, 'handR', -0.24 + sin(tap + 1.9) * 0.2, 0, -0.1)

  // Knees soft, feet planted — a standing desk stance.
  pair(p, 'thigh', -0.16, 0, 0.05)
  pair(p, 'shin', 0.24)
  pair(p, 'foot', -0.08)
}

/** Inspecting — one hand presenting an object, the other at the chin. */
function inspect(t, p) {
  const turn = sin(t * 0.5)
  p[EX_BOB] = sin(t * 1.2) * 0.01
  p[EX_LEAN] = -0.05

  set(p, 'hips', 0.01, 0.06, 0)
  set(p, 'spine', -0.03, 0.05, 0)
  set(p, 'chest', -0.04, 0.1, 0)
  set(p, 'neck', -0.1, -0.06, 0.04)
  set(p, 'head', -0.14 + sin(t * 0.8) * 0.03, -0.14 + turn * 0.1, 0.09)

  // Left arm out, holding the thing being examined.
  set(p, 'clavL', 0, 0, -0.5)
  set(p, 'armL', -1.24 + sin(t * 1.1) * 0.05, -0.25, -0.14)
  set(p, 'foreL', -0.34, 0, 0)
  set(p, 'handL', -0.16, 0, sin(t * 1.3) * 0.14)

  // Right hand to the chin.
  set(p, 'clavR', 0, 0, 0.34)
  set(p, 'armR', -1.05, -0.3, 0.12)
  set(p, 'foreR', -1.62, 0, 0)
  set(p, 'handR', -0.3, 0, -0.2)

  pair(p, 'thigh', -0.04, 0, 0.04)
  pair(p, 'shin', 0.1)
}

/** Building — both hands assembling something at chest height. */
function build(t, p) {
  const w = t * 2.3
  const a = sin(w)
  const b = sin(w + Math.PI)

  p[EX_BOB] = -0.018 + abs(sin(w)) * 0.012
  p[EX_LEAN] = -0.09
  p[EX_ROLL] = a * 0.03

  set(p, 'hips', 0.03, a * 0.05, 0)
  set(p, 'spine', -0.05, -a * 0.04, 0)
  set(p, 'chest', -0.05, a * 0.06, 0)
  set(p, 'neck', -0.14, 0, 0)
  set(p, 'head', -0.16, a * 0.06, 0)

  set(p, 'clavL', 0.02, 0, -0.44)
  set(p, 'clavR', 0.02, 0, 0.44)
  set(p, 'armL', -1.0 + a * 0.3, -0.14, -0.2)
  set(p, 'armR', -1.0 + b * 0.3, 0.14, 0.2)
  set(p, 'foreL', -0.78 - a * 0.22, 0.2, 0)
  set(p, 'foreR', -0.78 - b * 0.22, -0.2, 0)
  set(p, 'handL', -0.1, 0, sin(w * 2) * 0.3)
  set(p, 'handR', -0.1, 0, -sin(w * 2) * 0.3)

  pair(p, 'thigh', -0.1, 0, 0.06)
  pair(p, 'shin', 0.16)
  pair(p, 'foot', -0.05)
}

/** Pointing — right arm extended at the content, body opened toward it. */
function point(t, p) {
  const hold = 0.86 + sin(t * 1.4) * 0.14
  p[EX_BOB] = sin(t * 1.2) * 0.009
  p[EX_TURN] = -0.16

  set(p, 'hips', 0.01, -0.1, 0)
  set(p, 'spine', -0.03, -0.12, 0)
  set(p, 'chest', -0.03, -0.24, 0)
  set(p, 'neck', -0.04, -0.12, 0)
  set(p, 'head', -0.05, -0.3, -0.04)

  set(p, 'clavR', -0.1, 0, 0.6 * hold)
  set(p, 'armR', -1.32 * hold, -0.34, 0.2)
  set(p, 'foreR', -0.1, 0, 0)
  set(p, 'handR', 0, 0, -0.1)

  set(p, 'clavL', 0, 0, -0.06)
  set(p, 'armL', 0.14, 0, -0.06)
  set(p, 'foreL', -0.4, 0, 0)

  set(p, 'thighL', 0.03, 0, -0.05)
  set(p, 'thighR', -0.05, 0, 0.06)
  set(p, 'shinL', 0.08)
}

/** Celebrating — arms up, small repeated hop, chin lifted. */
function celebrate(t, p) {
  const hop = abs(sin(t * 2.6))
  const pump = sin(t * 2.6)

  p[EX_BOB] = hop * 0.11
  p[EX_LEAN] = 0.06
  p[EX_ROLL] = sin(t * 1.3) * 0.03

  set(p, 'hips', -0.04, sin(t * 1.3) * 0.06, 0)
  set(p, 'spine', 0.07, 0, 0)
  set(p, 'chest', 0.06, 0, 0)
  set(p, 'neck', 0.1, 0, 0)
  set(p, 'head', 0.18, sin(t * 1.6) * 0.1, 0)

  set(p, 'clavL', -0.1, 0, -1.62 - pump * 0.14)
  set(p, 'clavR', -0.1, 0, 1.62 + pump * 0.14)
  set(p, 'armL', -0.16, 0, -0.3)
  set(p, 'armR', -0.16, 0, 0.3)
  set(p, 'foreL', -0.34 - pump * 0.2, 0, -0.16)
  set(p, 'foreR', -0.34 - pump * 0.2, 0, 0.16)
  pair(p, 'hand', -0.1, 0, 0.2)

  // Legs tuck slightly at the top of the hop.
  pair(p, 'thigh', -0.2 * hop, 0, 0.08)
  pair(p, 'shin', 0.34 * hop)
  pair(p, 'foot', -0.2 * hop)
}

/** Deploying — both palms push forward, release, reset. A shipping gesture. */
function deploy(t, p) {
  const k = (sin(t * 1.7) + 1) * 0.5 // 0 = wound up, 1 = fully extended
  p[EX_BOB] = -0.012 + k * 0.008
  p[EX_LEAN] = -0.08 - k * 0.05

  set(p, 'hips', 0.02, 0, 0)
  set(p, 'spine', -0.04, 0, 0)
  set(p, 'chest', -0.04 - k * 0.03, 0, 0)
  set(p, 'neck', -0.06, 0, 0)
  set(p, 'head', -0.05, sin(t * 0.7) * 0.05, 0)

  set(p, 'clavL', 0.02, 0, -0.3)
  set(p, 'clavR', 0.02, 0, 0.3)
  set(p, 'armL', -1.42 - k * 0.14, -0.1, -0.14)
  set(p, 'armR', -1.42 - k * 0.14, 0.1, 0.14)
  set(p, 'foreL', -0.66 + k * 0.6, 0.12, 0)
  set(p, 'foreR', -0.66 + k * 0.6, -0.12, 0)
  set(p, 'handL', -0.34 + k * 0.3, 0, 0.16)
  set(p, 'handR', -0.34 + k * 0.3, 0, -0.16)

  set(p, 'thighL', -0.06, 0, -0.05)
  set(p, 'thighR', 0.1, 0, 0.05)
  set(p, 'shinR', 0.2)
  pair(p, 'foot', -0.06)
}

export const CLIPS = { idle, walk, run, look, type, inspect, build, point, celebrate, deploy }

/**
 * Carrying bias, layered on top of the blended pose in proportion to how many
 * props the character has collected. By the contact section they are hauling
 * a whole career, and the silhouette should say so.
 */
export function applyLoad(p, load, t) {
  if (load <= 0) return
  const l = load
  p[EX_LEAN] += -0.05 * l
  p[EX_BOB] += -0.012 * l
  p[JI.spine * 3] += -0.035 * l
  p[JI.chest * 3] += 0.05 * l // chest opens back to counterweight the pack
  p[JI.neck * 3] += -0.02 * l
  p[JI.clavL * 3 + 2] += -0.07 * l
  p[JI.clavR * 3 + 2] += 0.07 * l
  p[JI.clavL * 3] += 0.05 * l
  p[JI.clavR * 3] += 0.05 * l
  // Wider, more planted stance.
  p[JI.thighL * 3 + 2] += -0.05 * l
  p[JI.thighR * 3 + 2] += 0.05 * l
  p[JI.shinL * 3] += 0.05 * l
  p[JI.shinR * 3] += 0.05 * l
  // A little strain in the shoulders.
  const strain = sin(t * 2.1) * 0.012 * l
  p[JI.chest * 3 + 2] += strain
}
