import * as THREE from 'three'
import { clamp, smoothstep } from './kit'

/**
 * The journey's score.
 *
 * Nine stations, one per section, laid along a gently weaving path. Each entry
 * declares what the character does there, how the camera frames it, and which
 * environment loads. Everything downstream is derived from this table, so the
 * whole experience can be re-timed or re-blocked from one place.
 *
 * `sel`     — the DOM section this station is anchored to. Scroll position is
 *             measured from the real element, so the 3D beat and the copy on
 *             screen can never drift apart.
 * `actions` — clip weights while dwelling here. Blended, so no two stations
 *             read as the same pose.
 * `cam.off` — camera offset in the path's own frame: [right, up, forward].
 *             Positive forward puts the camera ahead on the path looking back,
 *             which is what keeps the character's front — and its collected
 *             props — facing the viewer.
 * `cam.screenX` — where the character sits in frame, −1..1. The page's copy is
 *             left-weighted, so the character lives in the right third.
 * `face`    — how far the character turns from its heading toward the camera
 *             while idling. 0 = stays on the path, 1 = square to lens.
 */
export const STAGES = [
  {
    id: 'hero',
    sel: '#hero',
    env: 'hero',
    caption: 'Entering the workspace',
    actions: { type: 1 },
    face: 0.55,
    cam: { off: [3.2, 1.5, 5.2], look: 1.1, screenX: 0.42, screenY: -0.05, fov: 40 },
  },
  {
    id: 'about',
    sel: '#about',
    env: 'about',
    caption: 'Mapping the system',
    actions: { look: 0.7, inspect: 0.3 },
    face: 0.66,
    cam: { off: [4.0, 1.9, 4.2], look: 1.15, screenX: 0.44, screenY: -0.06, fov: 42 },
  },
  {
    id: 'experience',
    sel: '#experience',
    env: 'experience',
    caption: 'Walking the timeline',
    actions: { point: 0.75, look: 0.25 },
    face: 0.5,
    cam: { off: [2.6, 1.4, 5.6], look: 1.05, screenX: 0.4, screenY: -0.04, fov: 38 },
  },
  {
    id: 'projects',
    sel: '#projects',
    env: 'projects',
    caption: 'Inspecting the builds',
    actions: { inspect: 0.8, point: 0.2 },
    face: 0.72,
    cam: { off: [4.4, 2.1, 3.8], look: 1.2, screenX: 0.46, screenY: -0.08, fov: 44 },
  },
  {
    id: 'data',
    sel: '#data',
    env: 'data',
    caption: 'Wiring the pipeline',
    actions: { type: 0.5, build: 0.5 },
    face: 0.6,
    cam: { off: [3.0, 1.3, 4.4], look: 1.0, screenX: 0.42, screenY: -0.05, fov: 42 },
  },
  {
    id: 'architecture',
    sel: '#architecture',
    env: 'architecture',
    caption: 'Assembling the stack',
    actions: { build: 0.8, inspect: 0.2 },
    face: 0.68,
    cam: { off: [4.6, 2.4, 4.0], look: 1.25, screenX: 0.44, screenY: -0.09, fov: 44 },
  },
  {
    id: 'stack',
    sel: '#stack',
    env: 'stack',
    caption: 'Calibrating the toolkit',
    actions: { look: 0.5, point: 0.5 },
    face: 0.6,
    cam: { off: [3.4, 1.8, 5.4], look: 1.3, screenX: 0.4, screenY: -0.07, fov: 40 },
  },
  {
    id: 'achievements',
    sel: '#achievements',
    env: 'achievements',
    caption: 'Reaching the summit',
    actions: { celebrate: 1 },
    face: 0.8,
    cam: { off: [2.8, 1.6, 4.6], look: 1.2, screenX: 0.44, screenY: -0.06, fov: 40 },
  },
  {
    id: 'contact',
    sel: '#contact',
    env: 'contact',
    caption: 'Opening the channel',
    actions: { deploy: 0.7, point: 0.3 },
    face: 0.74,
    cam: { off: [3.6, 1.7, 5.0], look: 1.15, screenX: 0.38, screenY: -0.05, fov: 42 },
  },
]

export const STAGE_COUNT = STAGES.length

/** Distance between stations, in metres. */
const SPACING = 15

/**
 * Station world positions — a slow lateral weave so the path never reads as a
 * corridor on rails, and the camera gets a changing angle for free.
 */
export const STATIONS = STAGES.map((_, i) => new THREE.Vector3(
  Math.sin(i * 0.85) * 2.6,
  0,
  -i * SPACING
))

/**
 * Of each inter-station scroll span, this much at either end is spent standing
 * still at a station. The character therefore dwells while a section is being
 * read, and travels while the reader is between sections.
 */
const DWELL = 0.19
const TRAVEL = 1 - DWELL * 2

/** Travel easing across one segment: flat, accelerate, cruise, decelerate, flat. */
export function segmentEase(f) {
  return smoothstep(clamp((f - DWELL) / TRAVEL))
}

const _a = new THREE.Vector3()
const _b = new THREE.Vector3()

/**
 * Sample the path at a continuous station coordinate.
 * @param {number} stageT 0 .. STAGE_COUNT-1
 * @param {THREE.Vector3} outPos
 * @param {THREE.Vector3} outFwd unit heading
 */
export function samplePath(stageT, outPos, outFwd) {
  const last = STAGE_COUNT - 1
  const t = clamp(stageT, 0, last)
  const i = Math.min(Math.floor(t), last - 1)
  const f = t - i

  _a.copy(STATIONS[i])
  _b.copy(STATIONS[i + 1])

  outPos.lerpVectors(_a, _b, segmentEase(f))
  outFwd.subVectors(_b, _a).normalize()
  return outPos
}

/** Which station is nearest, and how strongly we are parked at it. */
export function stationAt(stageT) {
  const last = STAGE_COUNT - 1
  const t = clamp(stageT, 0, last)
  const i = Math.min(Math.floor(t), last - 1)
  const f = t - i
  const e = segmentEase(f)
  // Below the halfway point of the eased travel we still belong to station i.
  const index = e < 0.5 ? i : i + 1
  return { index, blend: e }
}

/**
 * Blend two stations' camera settings. Called with the same eased factor that
 * drives the character, so framing and motion stay locked together.
 */
export function blendCam(a, b, e, out) {
  for (let k = 0; k < 3; k++) out.off[k] = a.off[k] + (b.off[k] - a.off[k]) * e
  out.look = a.look + (b.look - a.look) * e
  out.screenX = a.screenX + (b.screenX - a.screenX) * e
  out.screenY = a.screenY + (b.screenY - a.screenY) * e
  out.fov = a.fov + (b.fov - a.fov) * e
  return out
}

export const makeCamState = () => ({ off: [0, 0, 0], look: 1.1, screenX: 0.4, screenY: -0.05, fov: 42 })
