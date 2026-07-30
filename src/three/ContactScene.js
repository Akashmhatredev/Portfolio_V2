import { makeGlowTexture, deepDispose } from './helpers'

/**
 * CONTACT — subtle space environment.
 * Drifting particles that form constellation lines when they pass near one
 * another, over a field of twinkling stars. Minimal and elegant.
 */
export function createContactScene(THREE) {
  const group = new THREE.Group()
  const N = 70
  const LINK_DIST = 2.4
  const MAX_LINKS = N * 5

  let particles, ppos, pvel, stars, lines, linePositions

  const api = {
    init({ scene, camera }) {
      ppos = new Float32Array(N * 3)
      pvel = new Float32Array(N * 3)
      for (let i = 0; i < N; i++) {
        ppos[i * 3] = (Math.random() - 0.5) * 16
        ppos[i * 3 + 1] = (Math.random() - 0.5) * 9
        ppos[i * 3 + 2] = (Math.random() - 0.5) * 4
        pvel[i * 3] = (Math.random() - 0.5) * 0.12
        pvel[i * 3 + 1] = (Math.random() - 0.5) * 0.12
        pvel[i * 3 + 2] = (Math.random() - 0.5) * 0.05
      }
      const pgeo = new THREE.BufferGeometry()
      pgeo.setAttribute('position', new THREE.BufferAttribute(ppos, 3))
      particles = new THREE.Points(
        pgeo,
        new THREE.PointsMaterial({
          size: 0.22,
          map: makeGlowTexture('#FF6B50'),
          color: '#FF6B50',
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )

      // Constellation lines (dynamic).
      linePositions = new Float32Array(MAX_LINKS * 6)
      const lgeo = new THREE.BufferGeometry()
      lgeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3))
      lines = new THREE.LineSegments(
        lgeo,
        new THREE.LineBasicMaterial({
          color: '#FF4B2F',
          transparent: true,
          opacity: 0.25,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )

      // Distant twinkling stars.
      const sc = 800
      const spos = new Float32Array(sc * 3)
      const sphase = new Float32Array(sc)
      for (let i = 0; i < sc; i++) {
        spos[i * 3] = (Math.random() - 0.5) * 40
        spos[i * 3 + 1] = (Math.random() - 0.5) * 24
        spos[i * 3 + 2] = -8 - Math.random() * 14
        sphase[i] = Math.random() * Math.PI * 2
      }
      const sgeo = new THREE.BufferGeometry()
      sgeo.setAttribute('position', new THREE.BufferAttribute(spos, 3))
      stars = new THREE.Points(
        sgeo,
        new THREE.PointsMaterial({ size: 0.07, color: '#CFD3DA', transparent: true, opacity: 0.7, depthWrite: false })
      )
      api.sphase = sphase

      group.add(stars, lines, particles)
      scene.add(group)
      camera.position.set(0, 0, 10)
    },

    update({ elapsed, delta, mouse, camera }) {
      const dt = Math.min(delta || 0.016, 0.05)
      // Drift + soft bounds.
      for (let i = 0; i < N; i++) {
        ppos[i * 3] += pvel[i * 3] * dt * 6
        ppos[i * 3 + 1] += pvel[i * 3 + 1] * dt * 6
        ppos[i * 3 + 2] += pvel[i * 3 + 2] * dt * 6
        if (Math.abs(ppos[i * 3]) > 9) pvel[i * 3] *= -1
        if (Math.abs(ppos[i * 3 + 1]) > 5.5) pvel[i * 3 + 1] *= -1
        if (Math.abs(ppos[i * 3 + 2]) > 3) pvel[i * 3 + 2] *= -1
      }
      particles.geometry.attributes.position.needsUpdate = true

      // Rebuild constellation links.
      let li = 0
      for (let i = 0; i < N && li < MAX_LINKS; i++) {
        for (let j = i + 1; j < N && li < MAX_LINKS; j++) {
          const dx = ppos[i * 3] - ppos[j * 3]
          const dy = ppos[i * 3 + 1] - ppos[j * 3 + 1]
          const dz = ppos[i * 3 + 2] - ppos[j * 3 + 2]
          if (dx * dx + dy * dy + dz * dz < LINK_DIST * LINK_DIST) {
            linePositions[li * 6] = ppos[i * 3]
            linePositions[li * 6 + 1] = ppos[i * 3 + 1]
            linePositions[li * 6 + 2] = ppos[i * 3 + 2]
            linePositions[li * 6 + 3] = ppos[j * 3]
            linePositions[li * 6 + 4] = ppos[j * 3 + 1]
            linePositions[li * 6 + 5] = ppos[j * 3 + 2]
            li++
          }
        }
      }
      lines.geometry.setDrawRange(0, li * 2)
      lines.geometry.attributes.position.needsUpdate = true

      stars.material.opacity = 0.55 + Math.sin(elapsed * 2) * 0.15
      group.rotation.y += (mouse.x * 0.15 - group.rotation.y) * 0.03
      group.rotation.x += (-mouse.y * 0.1 - group.rotation.x) * 0.03
      camera.position.x += (mouse.x * 0.6 - camera.position.x) * 0.03
      camera.lookAt(0, 0, 0)
    },

    resize({ size, camera }) {
      camera.position.z = size.w < 768 ? 13 : 10
    },

    dispose() {
      deepDispose(group)
    },
  }

  return api
}
