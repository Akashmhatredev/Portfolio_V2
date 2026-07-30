/**
 * Hero particle field — "hold to blast".
 *
 * A shell of points wrapped around an inner ring, drifting on its own axis.
 * Holding the pointer down charges the field: particles implode toward the
 * core and heat up to the ember accent. Releasing fires a shockwave that
 * expands outward and decays, leaving the field to settle back.
 *
 * All motion happens in the vertex shader — the CPU only pushes uniforms, so
 * the cost is flat regardless of particle count.
 */

const VERT = /* glsl */ `
  uniform float uTime;
  uniform float uCharge;    // 0..1 hold progress
  uniform float uBlast;     // seconds since the last blast, <0 when idle
  uniform vec2  uPointer;   // -1..1, smoothed
  uniform float uDpr;
  uniform float uScale;
  uniform float uSizeScale; // viewport-height normalisation

  attribute vec3  aHome;
  attribute float aRand;
  attribute float aSize;

  varying float vHeat;
  varying float vFade;

  // Cheap rotation about Y, used for the field's idle drift.
  vec3 rotY(vec3 p, float a) {
    float s = sin(a), c = cos(a);
    return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
  }

  void main() {
    vec3 home = aHome;
    float radius = length(home);

    // Idle: slow differential rotation — outer shell trails the core.
    vec3 pos = rotY(home, uTime * (0.16 - radius * 0.02));

    // Breathing wobble so the field never looks frozen.
    pos += normalize(home) * sin(uTime * 0.9 + aRand * 6.283) * 0.045;

    // Charging: implode and tighten.
    float implode = uCharge * (0.30 + 0.14 * aRand);
    pos *= 1.0 - implode;
    pos += normalize(home) * sin(uTime * 14.0 + aRand * 20.0) * uCharge * 0.05;

    // Blast: a gaussian band races outward from the core, then decays.
    float heat = uCharge;
    if (uBlast >= 0.0) {
      float front = uBlast * 5.2;
      float band = exp(-pow((radius - front) * 1.5, 2.0));
      float decay = exp(-uBlast * 0.85);
      pos += normalize(home) * band * 2.6 * (0.6 + 0.8 * aRand) * decay;
      heat = max(heat, band * decay);
    }

    // Pointer parallax — the field leans away from the cursor.
    pos.x += uPointer.x * (0.28 + radius * 0.06);
    pos.y += uPointer.y * (0.22 + radius * 0.05);

    pos *= uScale;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    // Perspective-correct sizing: ~2-4 CSS px at rest, swelling when hot.
    gl_PointSize = aSize * uDpr * uSizeScale * (13.0 / max(-mv.z, 0.001)) * (1.0 + heat * 1.2);

    vHeat = clamp(heat, 0.0, 1.0);
    vFade = smoothstep(4.6, 1.0, radius) * 0.55 + 0.45;
  }
`

const FRAG = /* glsl */ `
  precision mediump float;

  uniform vec3 uCold;
  uniform vec3 uHot;
  uniform float uOpacity;

  varying float vHeat;
  varying float vFade;

  void main() {
    // Round, soft-edged point sprite.
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float alpha = smoothstep(0.5, 0.06, d);

    vec3 color = mix(uCold, uHot, vHeat);
    gl_FragColor = vec4(color, alpha * vFade * uOpacity * (0.5 + vHeat * 0.5));
  }
`

export function createBlastScene(THREE) {
  const COUNT = 3400

  let points, material, geometry, ring
  let charge = 0
  let targetCharge = 0
  let blastAt = -1 // elapsed time of the last blast, -1 when idle

  return {
    init({ scene, camera }) {
      camera.position.set(0, 0, 7.2)

      const home = new Float32Array(COUNT * 3)
      const rand = new Float32Array(COUNT)
      const size = new Float32Array(COUNT)

      for (let i = 0; i < COUNT; i++) {
        let x, y, z
        if (i % 5 === 0) {
          // Every fifth particle joins a flat accretion ring — it gives the
          // cloud an axis to read against.
          const a = Math.random() * Math.PI * 2
          const r = 2.1 + Math.random() * 1.5
          x = Math.cos(a) * r
          z = Math.sin(a) * r
          y = (Math.random() - 0.5) * 0.22
        } else {
          // Uniform direction, radius biased to a hollow-ish shell.
          const u = Math.random() * 2 - 1
          const a = Math.random() * Math.PI * 2
          const s = Math.sqrt(1 - u * u)
          const r = 1.1 + Math.pow(Math.random(), 0.55) * 2.3
          x = Math.cos(a) * s * r
          y = u * r * 0.82
          z = Math.sin(a) * s * r
        }
        home[i * 3] = x
        home[i * 3 + 1] = y
        home[i * 3 + 2] = z
        rand[i] = Math.random()
        size[i] = 1.1 + Math.random() * 2.2
      }

      geometry = new THREE.BufferGeometry()
      // `position` is unused by the shader but three needs it for bounds.
      geometry.setAttribute('position', new THREE.BufferAttribute(home.slice(), 3))
      geometry.setAttribute('aHome', new THREE.BufferAttribute(home, 3))
      geometry.setAttribute('aRand', new THREE.BufferAttribute(rand, 1))
      geometry.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
      geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 12)

      material = new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uCharge: { value: 0 },
          uBlast: { value: -1 },
          uPointer: { value: new THREE.Vector2() },
          uDpr: { value: 1 },
          uScale: { value: 1 },
          uSizeScale: { value: 1 },
          uOpacity: { value: 0.8 },
          uCold: { value: new THREE.Color('#cfd3da') },
          uHot: { value: new THREE.Color('#ff4b2f') },
        },
      })

      points = new THREE.Points(geometry, material)
      points.rotation.z = 0.16
      scene.add(points)

      // A single faint wire ring anchors the composition.
      const ringGeo = new THREE.RingGeometry(3.55, 3.57, 128)
      const ringMat = new THREE.MeshBasicMaterial({
        color: '#2f323b',
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
      })
      ring = new THREE.Mesh(ringGeo, ringMat)
      ring.rotation.x = Math.PI / 2.32
      scene.add(ring)
    },

    update({ elapsed, delta, mouse, size, reduced }) {
      if (!material) return
      const u = material.uniforms

      // Ease the charge so press/release reads as a spring, not a switch.
      charge += (targetCharge - charge) * Math.min(delta * 6, 1)
      u.uCharge.value = reduced ? 0 : charge
      u.uTime.value = elapsed
      u.uDpr.value = size.dpr
      u.uPointer.value.set(mouse.x, mouse.y)

      if (blastAt >= 0) {
        const t = elapsed - blastAt
        u.uBlast.value = t
        if (t > 5) {
          blastAt = -1
          u.uBlast.value = -1
        }
      }

      if (ring) {
        ring.rotation.z = elapsed * 0.05
        ring.material.opacity = 0.45 + charge * 0.5
      }
      if (points) points.rotation.x = mouse.y * 0.12
    },

    resize({ size, camera }) {
      // Pull the camera back on narrow screens so the field stays whole.
      const aspect = size.w / Math.max(size.h, 1)
      camera.position.z = aspect < 0.8 ? 9.4 : aspect < 1.3 ? 8.2 : 7.2
      if (!material) return
      material.uniforms.uScale.value = aspect < 0.8 ? 0.78 : 1
      // Keep apparent dot size constant across viewport heights.
      material.uniforms.uSizeScale.value = Math.max(size.h, 1) / 900
    },

    // --- interaction API, driven by the hero component ---
    setCharge(v) {
      targetCharge = Math.max(0, Math.min(1, v))
    },
    blast(elapsed) {
      blastAt = elapsed
      targetCharge = 0
      charge = 1 // start hot, let the shader decay it
    },

    dispose() {
      geometry?.dispose()
      material?.dispose()
      ring?.geometry?.dispose()
      ring?.material?.dispose()
      points = material = geometry = ring = null
    },
  }
}
