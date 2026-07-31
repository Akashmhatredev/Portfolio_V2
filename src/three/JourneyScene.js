import * as THREE from 'three'
import { PAL, clamp, smoothstep, damp, moteField, clearKit } from './journey/kit'
import { createCharacter } from './journey/character'
import { loadGltfCharacter } from './journey/gltfCharacter'
import { PROPS, PROP_COUNT, mountProp } from './journey/props'
import { ENVIRONMENTS } from './journey/environments'
import { STAGES, STAGE_COUNT, STATIONS, samplePath, stationAt, blendCam, makeCamState, segmentEase } from './journey/stages'

/**
 * The journey world — one persistent scene that the whole page scrolls through.
 *
 * Architecture:
 *   • The character is the only thing that truly moves. It walks a fixed path
 *     of nine stations, one per section.
 *   • Scroll maps to a continuous station coordinate `stageT` (0 → 8). Every
 *     other quantity — position, gait, camera framing, prop attachment,
 *     environment loading — is derived from it, so the entire experience is a
 *     pure function of scroll and reverses exactly when the user scrolls up.
 *   • Nothing is keyframed on a timeline. There is no state to get out of sync.
 *
 * Motion feel comes from damping rather than tweening: `stageT` chases the
 * scroll, the character chases `stageT`, and the camera chases the character.
 * Each link adds a little lag, which is what makes the world feel connected to
 * the page instead of glued to it.
 */
export function createJourneyScene({ onState, quality = 'high' } = {}) {
  return function journeyFactory() {
    const world = new THREE.Group()

    const character = createCharacter()
    const camState = makeCamState()

    // --- scroll state ---------------------------------------------------
    let stageTTarget = 0
    let stageT = 0

    // --- character state ------------------------------------------------
    const pathPos = new THREE.Vector3()
    const pathFwd = new THREE.Vector3(0, 0, -1)
    const charPos = new THREE.Vector3()
    const prevCharPos = new THREE.Vector3()
    let charYaw = 0
    let speed = 0

    // --- camera state ---------------------------------------------------
    const camTarget = new THREE.Vector3()
    const camPos = new THREE.Vector3()
    const lookTarget = new THREE.Vector3()
    const lookAt = new THREE.Vector3()
    let camReady = false
    let currentFov = STAGES[0].cam.fov

    // Scratch — the update loop must not allocate.
    const _right = new THREE.Vector3()
    const _up = new THREE.Vector3(0, 1, 0)
    const _trueUp = new THREE.Vector3()
    const _dir = new THREE.Vector3()
    const _off = new THREE.Vector3()
    const _fwdBasis = new THREE.Vector3()
    const _rightBasis = new THREE.Vector3()
    const _toCam = new THREE.Vector3()

    // --- lights that travel with the character --------------------------
    let keyLight, rimLight, fillLight

    // --- lazily built content -------------------------------------------
    const envs = new Map() // stage index → { group, update }
    const propsByStage = new Map() // stage index → mounted prop handles
    let depthField = null

    // Attachment window per stage, in stageT units: normally the station ±0.5,
    // but shifted inward at the ends of the path so the first and last stations
    // still get a full unit of travel to attach over.
    const LAST = STAGE_COUNT - 1
    const WINDOWS = STAGES.map((_, i) => {
      let a = i - 0.5
      let b = i + 0.5
      if (a < 0) { a = 0; b = 1 }
      if (b > LAST + 0.5) { b = LAST + 0.5; a = b - 1 }
      return { a, span: b - a }
    })

    let framing = 1 // responsive multiplier on camera distance
    // Responsive nudge to where the figure sits in frame. The stage table is
    // authored for a wide, two-column layout; a single narrow column has no
    // empty side lane, so on phones the character drops into the lower-right
    // corner and shrinks rather than sitting behind the body copy.
    let screenXBias = 0
    let screenYBias = 0
    let aspect = 1.6
    let elapsed = 0
    let lastCaption = ''
    let lastCollected = -1
    let collected = 0

    // -------------------------------------------------------------------
    // Build helpers
    // -------------------------------------------------------------------

    /** Heading at a station, used to orient its environment. */
    const stationYaw = (i) => {
      const a = STATIONS[Math.min(i, STAGE_COUNT - 2)]
      const b = STATIONS[Math.min(i + 1, STAGE_COUNT - 1)]
      return Math.atan2(b.x - a.x, b.z - a.z)
    }

    function ensureEnv(i) {
      if (envs.has(i) || i < 0 || i >= STAGE_COUNT) return
      const factory = ENVIRONMENTS[STAGES[i].env]
      if (!factory) return
      const env = factory()
      env.group.position.copy(STATIONS[i])
      env.group.rotation.y = stationYaw(i)
      world.add(env.group)
      envs.set(i, env)
    }

    function ensureProps(i) {
      if (propsByStage.has(i)) return
      const stage = STAGES[i]
      const specs = PROPS.filter((p) => p.stage === stage.id)
      const mounted = specs.map((spec) => {
        const socket = character.sockets[spec.socket]
        if (!socket) {
          if (import.meta.env?.DEV) console.warn('[journey] unknown socket', spec.socket)
          return null
        }
        return mountProp(spec, socket)
      })
      propsByStage.set(i, mounted.filter(Boolean))
    }

    // -------------------------------------------------------------------
    // Scene API
    // -------------------------------------------------------------------

    const api = {
      init({ scene, camera, renderer }) {
        // Cinematic response curve, and a horizon that dissolves into the same
        // near-black the page background uses — that is what makes the nine
        // environments feel like one continuous space with no seams.
        renderer.toneMapping = THREE.ACESFilmicToneMapping
        renderer.toneMappingExposure = 1.12
        scene.fog = new THREE.Fog(new THREE.Color(PAL.ground), 13, 56)

        camera.near = 0.35
        camera.far = 300
        camera.fov = currentFov
        camera.updateProjectionMatrix()

        // Ambient wrap: cool from above, near-black bounce from the floor.
        const hemi = new THREE.HemisphereLight(0x2b3140, 0x07080c, 1.3)
        world.add(hemi)

        // A soft global key so the sets read even before the travelling lights
        // reach them. Direction only — no shadow maps anywhere in this scene;
        // the character carries its own contact pool instead, which costs one
        // sprite rather than a depth pass.
        const sun = new THREE.DirectionalLight(0xfff2ea, 1.1)
        sun.position.set(6, 10, 5)
        world.add(sun)

        // These three follow the character, so it is always the best-lit thing
        // in frame no matter which environment it is standing in. Bright enough
        // to punch through the sections' dark legibility washes, but the warm
        // key has to clearly dominate: the ember accent is a rim kiss on the
        // edge of the figure, not a colour cast over the whole world.
        keyLight = new THREE.PointLight(0xfff0e4, 44, 13, 2)
        rimLight = new THREE.PointLight(PAL.accent, 7, 8, 2)
        fillLight = new THREE.PointLight(0x9db4d8, 17, 12, 2)
        world.add(keyLight, rimLight, fillLight)

        world.add(character.root)

        // Global depth haze spanning the whole journey — one draw call of
        // parallax that ties the sets together.
        depthField = moteField(quality === 'low' ? 260 : 620, [70, 26, 150], PAL.inkDim, 0.05, 0.3)
        depthField.position.set(0, 0, -(STAGE_COUNT - 1) * 7.5)
        world.add(depthField)

        scene.add(world)

        // Station 0 and its neighbour up front, so the first frame is complete.
        ensureEnv(0)
        ensureEnv(1)
        ensureProps(0)

        // Prime positions so the opening frame is already framed correctly.
        samplePath(0, pathPos, pathFwd)
        charPos.copy(pathPos)
        prevCharPos.copy(pathPos)
        charYaw = Math.atan2(pathFwd.x, pathFwd.z)

        // Dev-only inspection handle: draw-call budget, live station coordinate
        // and the scene graph, for profiling and for driving the visual probe.
        if (import.meta.env?.DEV) {
          window.__journey = {
            renderer,
            scene,
            character,
            get stageT() {
              return stageT
            },
            get target() {
              return stageTTarget
            },
            get collected() {
              return collected
            },
            get info() {
              return {
                calls: renderer.info.render.calls,
                triangles: renderer.info.render.triangles,
                lines: renderer.info.render.lines,
                points: renderer.info.render.points,
                geometries: renderer.info.memory.geometries,
                textures: renderer.info.memory.textures,
                programs: renderer.info.programs?.length ?? 0,
              }
            },
          }
        }

        // Optional: hand the visuals to a real rigged model if one is provided.
        const modelUrl = import.meta.env?.VITE_JOURNEY_CHARACTER_URL
        if (modelUrl) {
          loadGltfCharacter(modelUrl, { targetHeight: character.height }).then((adapter) => {
            if (adapter) character.adoptGltf(adapter)
          })
        }
      },

      /**
       * Called by the stage component whenever scroll position changes.
       *
       * The upper bound runs half a station past the last one. The character
       * still stops at station 8 (samplePath clamps), but the extra half-step
       * of scroll — the footer — is what lets the contact section's props
       * finish snapping home, so the journey genuinely ends fully equipped.
       */
      setStageT(v) {
        stageTTarget = clamp(v, 0, STAGE_COUNT - 0.5)
      },

      /** Preload a station's set and props ahead of arrival. */
      preload(i) {
        ensureEnv(i)
        ensureProps(i)
      },

      update({ camera, size, mouse, delta }) {
        // Cap the step so a backgrounded tab or a long frame can't fling the
        // character across the world when it resumes.
        const dt = Math.min(delta || 0.016, 0.05)
        elapsed += dt

        // 1 — scroll → station coordinate, damped so sparse scroll events still
        //     produce continuous motion.
        stageT = damp(stageT, stageTTarget, 9, dt)

        // 2 — path position, then the character chasing it. The lag is what
        //     makes the figure feel like it has mass.
        samplePath(stageT, pathPos, pathFwd)
        prevCharPos.copy(charPos)
        charPos.x = damp(charPos.x, pathPos.x, 7, dt)
        charPos.y = damp(charPos.y, pathPos.y, 7, dt)
        charPos.z = damp(charPos.z, pathPos.z, 7, dt)
        speed = prevCharPos.distanceTo(charPos) / dt

        // 3 — which station owns this moment
        const st = stationAt(stageT)
        const stage = STAGES[st.index]
        const segI = Math.min(Math.floor(clamp(stageT, 0, STAGE_COUNT - 1)), STAGE_COUNT - 2)
        const segE = segmentEase(clamp(stageT, 0, STAGE_COUNT - 1) - segI)

        // 4 — camera framing, blended across the segment with the same easing
        //     that drives the character, so nothing can drift apart.
        blendCam(STAGES[segI].cam, STAGES[segI + 1].cam, segE, camState)

        // Path frame: forward along the heading, right = up × forward.
        _fwdBasis.copy(pathFwd)
        _rightBasis.crossVectors(_up, _fwdBasis).normalize()

        const dist = framing
        _off
          .copy(_rightBasis).multiplyScalar(camState.off[0] * dist)
          .addScaledVector(_up, camState.off[1])
          .addScaledVector(_fwdBasis, camState.off[2] * dist)
        camTarget.copy(charPos).add(_off)
        lookTarget.copy(charPos).addScaledVector(_up, camState.look)

        if (!camReady) {
          camPos.copy(camTarget)
          lookAt.copy(lookTarget)
          camReady = true
        } else {
          camPos.x = damp(camPos.x, camTarget.x, 4.6, dt)
          camPos.y = damp(camPos.y, camTarget.y, 4.6, dt)
          camPos.z = damp(camPos.z, camTarget.z, 4.6, dt)
          lookAt.x = damp(lookAt.x, lookTarget.x, 6, dt)
          lookAt.y = damp(lookAt.y, lookTarget.y, 6, dt)
          lookAt.z = damp(lookAt.z, lookTarget.z, 6, dt)
        }

        // 5 — fov + off-centre framing. The character is placed at a chosen
        //     screen fraction by translating the camera laterally, which keeps
        //     perspective honest (no shearing) and keeps the figure clear of
        //     the page's left-weighted copy.
        if (Math.abs(currentFov - camState.fov) > 0.01) {
          currentFov = camState.fov
          camera.fov = currentFov
          camera.updateProjectionMatrix()
        }

        camera.position.copy(camPos)
        _dir.subVectors(lookAt, camPos)
        const viewDist = _dir.length() || 1
        _dir.divideScalar(viewDist)
        _right.crossVectors(_dir, _up).normalize()
        _trueUp.crossVectors(_right, _dir).normalize()

        const tanHalf = Math.tan((currentFov * 0.5 * Math.PI) / 180)
        const shiftX = -(camState.screenX + screenXBias) * viewDist * tanHalf * aspect
        const shiftY = -(camState.screenY + screenYBias) * viewDist * tanHalf

        // Pointer parallax, layered on top of the framing shift.
        const px = mouse.x * 0.5
        const py = mouse.y * 0.3

        camera.position
          .addScaledVector(_right, shiftX + px)
          .addScaledVector(_trueUp, shiftY + py)
        _off.copy(lookAt)
          .addScaledVector(_right, shiftX + px * 0.35)
          .addScaledVector(_trueUp, shiftY + py * 0.35)
        camera.lookAt(_off)

        // 6 — travelling lights, rigged to the CAMERA's basis rather than to
        //     world axes. The path weaves and each station frames from a
        //     different angle, so a fixed world offset puts the key on whichever
        //     side the lens happens not to be on and the figure goes to
        //     silhouette. Anchoring to the view keeps a proper three-point rig —
        //     off-axis warm key, cool fill opposite, ember rim from behind —
        //     pointing the right way at every station.
        _toCam.copy(_dir).negate() // character → camera

        keyLight.position.copy(charPos)
          .addScaledVector(_right, 1.7)
          .addScaledVector(_up, 2.4)
          .addScaledVector(_toCam, 2.0)

        fillLight.position.copy(charPos)
          .addScaledVector(_right, -2.1)
          .addScaledVector(_up, 1.1)
          .addScaledVector(_toCam, 1.3)

        // Behind the character relative to the lens — a true rim, so the ember
        // lands on the silhouette edge instead of washing the whole body.
        rimLight.position.copy(charPos)
          .addScaledVector(_up, 2.0)
          .addScaledVector(_toCam, -2.3)
        rimLight.intensity = 7 + Math.sin(elapsed * 1.4) * 1.2

        // 7 — gait. Speed comes from actual travelled distance, so the walk /
        //     run blend and the stride cadence are physically consistent with
        //     how fast the user is scrolling.
        const moving = smoothstep(clamp(speed / 1.5))
        const runBlend = clamp((speed - 3.0) / 3.2)
        const dwell = 1 - moving

        const w = { idle: 0.12 + dwell * 0.2 }
        if (moving > 0.001) {
          w.walk = moving * (1 - runBlend)
          w.run = moving * runBlend
        }
        for (const [clip, amount] of Object.entries(stage.actions)) {
          w[clip] = (w[clip] || 0) + dwell * amount * 0.95
        }
        character.setWeights(w)

        // Stride length ≈ 1.15m per gait cycle keeps the feet from skating.
        const cadence = clamp(speed / 1.15, 0, 3.4)

        // 8 — facing. Travelling: along the path. Dwelling: turned toward the
        //     lens by the station's own amount, for a three-quarter view that
        //     shows the collected kit.
        const pathYaw = Math.atan2(pathFwd.x, pathFwd.z)
        _dir.subVectors(camPos, charPos)
        const camYaw = Math.atan2(_dir.x, _dir.z)
        let delta2 = camYaw - pathYaw
        while (delta2 > Math.PI) delta2 -= Math.PI * 2
        while (delta2 < -Math.PI) delta2 += Math.PI * 2
        const wantYaw = pathYaw + delta2 * dwell * stage.face

        let dy = wantYaw - charYaw
        while (dy > Math.PI) dy -= Math.PI * 2
        while (dy < -Math.PI) dy += Math.PI * 2
        charYaw += dy * (1 - Math.exp(-6 * dt))

        character.root.position.copy(charPos)
        character.root.rotation.y = charYaw

        // 9 — props. Each stage's window is centred on its station, so a prop
        //     flies in as its section takes the screen and stays for good.
        collected = 0
        for (let i = 0; i < STAGE_COUNT; i++) {
          const handles = propsByStage.get(i)
          if (!handles) continue
          const local = clamp((stageT - WINDOWS[i].a) / WINDOWS[i].span)
          for (const h of handles) {
            h.setProgress(local, dt)
            collected += h.attached
          }
        }
        character.setLoad(clamp(collected / PROP_COUNT) * 0.85)
        character.update(dt, { cadence })

        // 10 — environments: build just ahead, animate what's near, hide the
        //      rest. Fog does the visual transition, so there is nothing to
        //      cross-fade.
        const centre = Math.round(stageT)
        for (let i = centre - 2; i <= centre + 2; i++) {
          if (i < 0 || i >= STAGE_COUNT) continue
          if (Math.abs(stageT - i) < 1.45) {
            ensureEnv(i)
            ensureProps(i)
          }
        }
        for (const [i, env] of envs) {
          const near = Math.abs(stageT - i)
          const vis = near < 1.85
          if (env.group.visible !== vis) env.group.visible = vis
          if (vis) env.update(elapsed, dt)
        }

        if (depthField) depthField.rotation.y = elapsed * 0.004

        // 11 — surface state for the DOM overlay
        if (onState) {
          const c = Math.round(collected)
          if (stage.caption !== lastCaption || c !== lastCollected) {
            lastCaption = stage.caption
            lastCollected = c
            onState({
              caption: stage.caption,
              stageId: stage.id,
              collected: c,
              total: PROP_COUNT,
            })
          }
        }
      },

      resize({ renderer, size }) {
        aspect = size.w / Math.max(size.h, 1)

        // A full-viewport scene is fill-rate bound, so trim the pixel ratio
        // below the shared rig's cap of 2 — the difference is invisible at
        // this scale and buys a lot of headroom on laptop GPUs.
        const cap = size.w < 820 ? 1.5 : 1.75
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap))
        renderer.setSize(size.w, size.h, false)

        // Pull the camera back on narrow viewports so the character and its
        // accumulated kit still fit the frame; push in on wide ones so the
        // figure reads at a decent size behind the copy.
        if (size.w < 700) {
          framing = 1.6
          screenXBias = 0.06
          screenYBias = -0.36
        } else if (size.w < 1100) {
          framing = 1.06
          screenXBias = 0.02
          screenYBias = -0.12
        } else {
          framing = 0.88
          screenXBias = 0
          screenYBias = 0
        }
      },

      dispose() {
        for (const handles of propsByStage.values()) handles.forEach((h) => h.dispose())
        propsByStage.clear()
        envs.clear()
        character.dispose()
        clearKit()
      },
    }

    return api
  }
}
