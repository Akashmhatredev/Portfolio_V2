import { makeGlowTexture, deepDispose } from './helpers'

/**
 * DATA ENGINEERING — Data Lakehouse (Medallion) Animation.
 * Raw particles rain into the Bronze layer, are cleansed/conformed through
 * Silver, and snap into an organised grid of insights in Gold. Continuous ETL.
 */
export function createLakehouseScene(THREE) {
  const group = new THREE.Group()
  const COUNT = 520
  const TOP = 6
  const BRONZE_Y = 3
  const SILVER_Y = 0
  const GOLD_Y = -3
  const BOTTOM = -4.2
  const SPREAD = 7

  const cBronze = new THREE.Color('#C2703D')
  const cSilver = new THREE.Color('#AEB9CC')
  const cGold = new THREE.Color('#FFCF6B')

  let points, positions, colors, data

  function makeLayer(y, color, w, label) {
    const g = new THREE.Group()
    // Glowing slab plate
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(w, 1.5),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.06,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    )
    plate.rotation.x = -Math.PI / 2.15
    plate.position.y = y
    // Edge frame
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, 1.5)),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.5 })
    )
    edges.rotation.x = -Math.PI / 2.15
    edges.position.y = y
    g.add(plate, edges)
    return g
  }

  const api = {
    init({ scene, camera }) {
      group.add(makeLayer(BRONZE_Y, cBronze, SPREAD + 1.5, 'Bronze'))
      group.add(makeLayer(SILVER_Y, cSilver, SPREAD, 'Silver'))
      group.add(makeLayer(GOLD_Y, cGold, SPREAD - 1.2, 'Gold'))

      positions = new Float32Array(COUNT * 3)
      colors = new Float32Array(COUNT * 3)
      data = []

      // Gold grid targets for the "organised insights" phase.
      const cols = 12
      for (let i = 0; i < COUNT; i++) {
        const gx = ((i % cols) / (cols - 1) - 0.5) * (SPREAD - 2)
        const gz = (Math.floor(i / cols) % 6) / 5 - 0.5
        data.push({
          x: (Math.random() - 0.5) * SPREAD,
          z: (Math.random() - 0.5) * 2,
          y: TOP - Math.random() * (TOP - BOTTOM),
          speed: 0.9 + Math.random() * 1.4,
          gx,
          gz: gz * 1.2,
        })
      }
      updateBuffers(0)

      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
      points = new THREE.Points(
        geo,
        new THREE.PointsMaterial({
          size: 0.17,
          map: makeGlowTexture('#ffffff'),
          vertexColors: true,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
      group.add(points)
      group.rotation.x = 0.15
      scene.add(group)
      camera.position.set(0, 0.5, 12)
    },

    update({ delta, mouse }) {
      updateBuffers(delta || 0.016)
      points.geometry.attributes.position.needsUpdate = true
      points.geometry.attributes.color.needsUpdate = true
      group.rotation.y += (mouse.x * 0.4 - group.rotation.y) * 0.04
    },

    resize({ size, camera }) {
      camera.position.z = size.w < 768 ? 15.5 : 12
    },

    dispose() {
      deepDispose(group)
    },
  }

  const tmp = new THREE.Color()
  function updateBuffers(dt) {
    for (let i = 0; i < COUNT; i++) {
      const p = data[i]
      p.y -= p.speed * dt
      if (p.y < BOTTOM) {
        p.y = TOP
        p.x = (Math.random() - 0.5) * SPREAD
        p.z = (Math.random() - 0.5) * 2
      }

      // Organisation factor grows as particles enter the Gold band.
      let x = p.x
      let z = p.z
      if (p.y < SILVER_Y) {
        const k = Math.min(1, (SILVER_Y - p.y) / (SILVER_Y - GOLD_Y))
        x = p.x + (p.gx - p.x) * k
        z = p.z + (p.gz - p.z) * k
      }

      positions[i * 3] = x
      positions[i * 3 + 1] = p.y
      positions[i * 3 + 2] = z

      // Colour by depth: bronze → silver → gold.
      if (p.y > BRONZE_Y) {
        tmp.copy(cBronze)
      } else if (p.y > SILVER_Y) {
        const k = (BRONZE_Y - p.y) / (BRONZE_Y - SILVER_Y)
        tmp.copy(cBronze).lerp(cSilver, k)
      } else if (p.y > GOLD_Y) {
        const k = (SILVER_Y - p.y) / (SILVER_Y - GOLD_Y)
        tmp.copy(cSilver).lerp(cGold, k)
      } else {
        tmp.copy(cGold)
      }
      colors[i * 3] = tmp.r
      colors[i * 3 + 1] = tmp.g
      colors[i * 3 + 2] = tmp.b
    }
  }

  return api
}
