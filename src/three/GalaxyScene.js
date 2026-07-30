import { makeGlowTexture, makeNode, deepDispose } from './helpers'
import { projects } from '../data/content.js'

/**
 * PROJECTS — Project Galaxy.
 * Each featured project is a glowing planet orbiting a bright core, set against
 * a deep starfield and drifting nebula. Ambient backdrop for the case studies.
 */
export function createGalaxyScene(THREE) {
  const group = new THREE.Group()
  const planetGroup = new THREE.Group()
  const planets = []
  let stars, nebula, core

  const api = {
    init({ scene, camera }) {
      // Core "sun" — kept small and dim so it never competes with the type
      // sitting on top of this backdrop.
      core = makeNode('#FF4B2F', 0.22, 1.8)
      core.userData.glow.material.opacity = 0.5
      group.add(core)

      // Orbiting project planets
      projects.forEach((p, i) => {
        const orbit = 3 + i * 1.9
        const holder = new THREE.Group()
        const planet = makeNode(p.color, 0.14 + i * 0.02, 0.9)
        planet.userData.glow.material.opacity = 0.45
        planet.position.x = orbit
        holder.add(planet)

        // Orbit ring
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(orbit - 0.015, orbit + 0.015, 128),
          new THREE.MeshBasicMaterial({
            color: p.color,
            transparent: true,
            opacity: 0.09,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
        ring.rotation.x = Math.PI / 2
        holder.add(ring)

        holder.rotation.z = (i / projects.length) * Math.PI * 2
        holder.userData = { speed: 0.12 - i * 0.02, tilt: (Math.random() - 0.5) * 0.4 }
        holder.rotation.x = holder.userData.tilt
        planetGroup.add(holder)
        planets.push(holder)
      })
      group.add(planetGroup)

      // Starfield
      const starCount = 1400
      const spos = new Float32Array(starCount * 3)
      for (let i = 0; i < starCount; i++) {
        const r = 14 + Math.random() * 26
        const th = Math.random() * Math.PI * 2
        const ph = Math.acos(2 * Math.random() - 1)
        spos[i * 3] = r * Math.sin(ph) * Math.cos(th)
        spos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th)
        spos[i * 3 + 2] = r * Math.cos(ph)
      }
      const sgeo = new THREE.BufferGeometry()
      sgeo.setAttribute('position', new THREE.BufferAttribute(spos, 3))
      stars = new THREE.Points(
        sgeo,
        new THREE.PointsMaterial({ size: 0.07, color: '#CFD3DA', transparent: true, opacity: 0.55, depthWrite: false })
      )

      // Nebula dust
      const nCount = 600
      const npos = new Float32Array(nCount * 3)
      const ncol = new Float32Array(nCount * 3)
      const a = new THREE.Color('#FF4B2F')
      const b = new THREE.Color('#8A8C93')
      const tmp = new THREE.Color()
      for (let i = 0; i < nCount; i++) {
        const r = 5 + Math.random() * 9
        const th = Math.random() * Math.PI * 2
        npos[i * 3] = Math.cos(th) * r + (Math.random() - 0.5) * 3
        npos[i * 3 + 1] = (Math.random() - 0.5) * 6
        npos[i * 3 + 2] = Math.sin(th) * r + (Math.random() - 0.5) * 3
        tmp.copy(a).lerp(b, Math.random())
        ncol.set([tmp.r, tmp.g, tmp.b], i * 3)
      }
      const ngeo = new THREE.BufferGeometry()
      ngeo.setAttribute('position', new THREE.BufferAttribute(npos, 3))
      ngeo.setAttribute('color', new THREE.BufferAttribute(ncol, 3))
      nebula = new THREE.Points(
        ngeo,
        new THREE.PointsMaterial({
          size: 0.28,
          map: makeGlowTexture('#ffffff'),
          vertexColors: true,
          transparent: true,
          opacity: 0.22,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )

      scene.add(stars, nebula, group)
      group.rotation.x = 0.35
      camera.position.set(0, 3.5, 15)
      camera.lookAt(0, 0, 0)
      api.camera = camera
    },

    update({ elapsed, mouse, camera }) {
      planets.forEach((h) => {
        h.rotation.z += h.userData.speed * 0.016
      })
      core.userData.glow.scale.setScalar(1.8 + Math.sin(elapsed * 1.5) * 0.18)
      stars.rotation.y = elapsed * 0.01
      nebula.rotation.y = -elapsed * 0.02
      group.rotation.y += (mouse.x * 0.4 - group.rotation.y) * 0.03
      camera.position.y += (3.5 - mouse.y * 1.6 - camera.position.y) * 0.03
      camera.lookAt(0, 0, 0)
    },

    resize({ size, camera }) {
      camera.position.z = size.w < 768 ? 20 : 15
    },

    dispose() {
      deepDispose(group)
      deepDispose(stars)
      deepDispose(nebula)
    },
  }

  return api
}
