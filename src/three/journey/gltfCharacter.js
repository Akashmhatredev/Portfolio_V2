/**
 * Optional GLTF character path.
 *
 * The journey ships with a procedural rig (character.js) so it always works
 * offline and never blocks on a download. If you later author or license a
 * rigged, animated developer model, drop it in `public/models/` and set:
 *
 *     VITE_JOURNEY_CHARACTER_URL=/models/developer.glb
 *
 * This module then loads it, drives its clips through a real AnimationMixer,
 * and re-parents the attachment sockets onto the model's bones. The procedural
 * rig keeps running invisibly underneath, so any socket without a matching
 * bone still gets sane, animated placement.
 *
 * Nothing here runs — not even a network request — unless that env var is set.
 * Any failure falls back silently to the procedural character.
 */

// Our action names → the clip names riggers actually ship, lowercased and
// stripped of non-alphanumerics before matching.
const CLIP_ALIASES = {
  idle: ['idle', 'breathingidle', 'standing', 'rest'],
  walk: ['walk', 'walking', 'walkforward'],
  run: ['run', 'running', 'jog', 'sprint'],
  look: ['look', 'lookaround', 'lookingaround', 'searching'],
  type: ['type', 'typing', 'keyboard', 'working'],
  inspect: ['inspect', 'inspecting', 'examine', 'holding'],
  build: ['build', 'building', 'assemble', 'crafting'],
  point: ['point', 'pointing', 'presenting', 'gesture'],
  celebrate: ['celebrate', 'celebrating', 'cheer', 'victory', 'happy'],
  deploy: ['deploy', 'deploying', 'push', 'throw', 'cast'],
}

// Sockets → bone names, covering the Mixamo, Ready Player Me and common
// Blender conventions. Unmatched sockets stay on the procedural rig.
const BONE_ALIASES = {
  handL: ['mixamorigLeftHand', 'LeftHand', 'hand_l', 'hand.L', 'handl'],
  handR: ['mixamorigRightHand', 'RightHand', 'hand_r', 'hand.R', 'handr'],
  shoulderL: ['mixamorigLeftShoulder', 'LeftShoulder', 'shoulder_l', 'shoulder.L'],
  shoulderR: ['mixamorigRightShoulder', 'RightShoulder', 'shoulder_r', 'shoulder.R'],
  backA: ['mixamorigSpine2', 'Spine2', 'spine_02', 'chest', 'upperchest'],
  backB: ['mixamorigSpine2', 'Spine2', 'spine_02', 'chest', 'upperchest'],
  backC: ['mixamorigSpine1', 'Spine1', 'spine_01', 'spine'],
  chestBadge: ['mixamorigSpine2', 'Spine2', 'chest', 'upperchest'],
  core: ['mixamorigSpine2', 'Spine2', 'chest', 'upperchest'],
  hipL: ['mixamorigHips', 'Hips', 'pelvis'],
  hipR: ['mixamorigHips', 'Hips', 'pelvis'],
  beltL: ['mixamorigHips', 'Hips', 'pelvis'],
  beltR: ['mixamorigHips', 'Hips', 'pelvis'],
}

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

/**
 * @returns adapter for character.adoptGltf(), or null if unavailable.
 */
export async function loadGltfCharacter(url, { targetHeight = 1.81 } = {}) {
  if (!url) return null
  try {
    const [{ GLTFLoader }, THREE] = await Promise.all([
      import('three/examples/jsm/loaders/GLTFLoader.js'),
      import('three'),
    ])

    const gltf = await new GLTFLoader().loadAsync(url)
    const object = gltf.scene
    if (!object) return null

    // Normalise to our 1.81m rig so sockets, camera framing and prop scales
    // all keep working regardless of how the model was exported.
    const bbox = new THREE.Box3().setFromObject(object)
    const size = new THREE.Vector3()
    bbox.getSize(size)
    const scale = size.y > 0.001 ? targetHeight / size.y : 1
    object.scale.setScalar(scale)
    object.position.y = -bbox.min.y * scale

    object.traverse((o) => {
      if (o.isMesh) {
        o.frustumCulled = false // skinned bounds go stale during blending
        o.castShadow = false
        o.receiveShadow = false
      }
    })

    // --- clips ---------------------------------------------------------
    const mixer = new THREE.AnimationMixer(object)
    const actions = {}
    for (const [action, aliases] of Object.entries(CLIP_ALIASES)) {
      const clip = gltf.animations.find((c) => {
        const n = norm(c.name)
        return aliases.some((a) => n === a || n.includes(a))
      })
      if (!clip) continue
      const a = mixer.clipAction(clip)
      a.play()
      a.enabled = true
      a.setEffectiveWeight(0)
      actions[action] = a
    }
    if (!Object.keys(actions).length) {
      // A model with no usable clips is worse than our procedural animation.
      mixer.stopAllAction()
      return null
    }

    // --- bones ---------------------------------------------------------
    const bones = new Map()
    object.traverse((o) => {
      if (o.isBone) bones.set(norm(o.name), o)
    })

    return {
      object,

      setWeights(next) {
        // Three.js sums weights, so normalise to keep the pose in range.
        let total = 0
        for (const k in next) if (actions[k]) total += next[k]
        for (const k in actions) {
          const w = next[k] || 0
          actions[k].setEffectiveWeight(total > 0 ? w / total : 0)
        }
      },

      update(dt) {
        mixer.update(dt)
      },

      /**
       * Move each socket onto its matching bone, keeping the offset our rig
       * already established (scaled into the bone's space).
       */
      rebindSockets(sockets) {
        for (const [name, aliases] of Object.entries(BONE_ALIASES)) {
          const s = sockets[name]
          if (!s) continue
          const bone = aliases.map((a) => bones.get(norm(a))).find(Boolean)
          if (!bone) continue
          const offset = s.position.clone()
          bone.add(s)
          // Bone space is scaled by the model's own units; undo it so the
          // offset stays a real-world distance.
          const bs = new THREE.Vector3()
          bone.getWorldScale(bs)
          const k = bs.x > 0.0001 ? 1 / bs.x : 1
          s.position.copy(offset.multiplyScalar(k))
          s.scale.setScalar(k)
        }
      },

      dispose() {
        mixer.stopAllAction()
        mixer.uncacheRoot(object)
      },
    }
  } catch (err) {
    if (import.meta.env?.DEV) console.warn('[journey] GLTF character unavailable:', err)
    return null
  }
}
