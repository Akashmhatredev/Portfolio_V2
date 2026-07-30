import { makeNode, makeEdge, makeGlowTexture, deepDispose } from './helpers'

/**
 * HERO — Workflow Engine Visualization.
 * A network of labelled nodes (Request → Manager → Finance/Operations → Completed)
 * with glowing energy paths and particles that travel continuously between nodes.
 * Camera + group respond to the cursor for parallax depth.
 */
export function createWorkflowScene(THREE) {
  const group = new THREE.Group()
  const particleGroup = new THREE.Group()

  // Node layout — a left-to-right approval pipeline.
  const defs = [
    { id: 'request', label: 'Request', pos: [-5.2, 1.4, 0], color: '#FF4B2F' },
    { id: 'manager', label: 'Manager', pos: [-2.4, -1.2, 0.6], color: '#FF6B50' },
    { id: 'finance', label: 'Finance', pos: [0.4, 1.7, -0.4], color: '#8A8C93' },
    { id: 'operations', label: 'Operations', pos: [2.6, -1.5, 0.5], color: '#C3C3C3' },
    { id: 'completed', label: 'Completed', pos: [5.3, 0.9, 0], color: '#FF6B50' },
  ]
  const edges = [
    ['request', 'manager'],
    ['manager', 'finance'],
    ['manager', 'operations'],
    ['finance', 'completed'],
    ['operations', 'completed'],
  ]

  const nodes = {}
  let particles, particleData, positions, colorsAttr
  const PER_EDGE = 14

  const api = {
    init({ scene, camera }) {
      api.camera = camera

      // Nodes
      defs.forEach((d) => {
        const n = makeNode(d.color, 0.16, 1.5)
        n.position.set(...d.pos)
        n.userData.def = d
        group.add(n)
        nodes[d.id] = n
      })

      // Edges (glowing paths)
      api.edgeVecs = edges.map(([a, b]) => {
        const va = nodes[a].position.clone()
        const vb = nodes[b].position.clone()
        group.add(makeEdge(va, vb, '#FF4B2F', 0.22))
        return { va, vb, color: new THREE.Color('#FF6B50') }
      })

      // Traveling particles — one Points cloud, positions updated per frame.
      const count = edges.length * PER_EDGE
      positions = new Float32Array(count * 3)
      const colorArr = new Float32Array(count * 3)
      particleData = []
      let i = 0
      api.edgeVecs.forEach((e, ei) => {
        for (let k = 0; k < PER_EDGE; k++) {
          particleData.push({
            edge: ei,
            t: k / PER_EDGE,
            speed: 0.08 + Math.random() * 0.12,
          })
          const c = e.color
          colorArr[i * 3] = c.r
          colorArr[i * 3 + 1] = c.g
          colorArr[i * 3 + 2] = c.b
          i++
        }
      })
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      geo.setAttribute('color', new THREE.BufferAttribute(colorArr, 3))
      colorsAttr = geo.getAttribute('color')
      const mat = new THREE.PointsMaterial({
        size: 0.16,
        map: makeGlowTexture('#ffffff'),
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
      })
      particles = new THREE.Points(geo, mat)
      particleGroup.add(particles)

      // Ambient dust behind the graph for depth.
      const dustCount = 260
      const dpos = new Float32Array(dustCount * 3)
      for (let d = 0; d < dustCount; d++) {
        dpos[d * 3] = (Math.random() - 0.5) * 22
        dpos[d * 3 + 1] = (Math.random() - 0.5) * 14
        dpos[d * 3 + 2] = -4 - Math.random() * 8
      }
      const dgeo = new THREE.BufferGeometry()
      dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3))
      const dust = new THREE.Points(
        dgeo,
        new THREE.PointsMaterial({
          size: 0.06,
          color: '#FF4B2F',
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        })
      )
      api.dust = dust

      scene.add(group, particleGroup, dust)
      camera.position.set(0, 0, 9)
    },

    update({ elapsed, mouse, camera }) {
      // Advance particles along their edges.
      for (let i = 0; i < particleData.length; i++) {
        const p = particleData[i]
        p.t += p.speed * 0.016
        if (p.t > 1) p.t -= 1
        const e = api.edgeVecs[p.edge]
        const x = e.va.x + (e.vb.x - e.va.x) * p.t
        const y = e.va.y + (e.vb.y - e.va.y) * p.t
        const z = e.va.z + (e.vb.z - e.va.z) * p.t
        positions[i * 3] = x
        positions[i * 3 + 1] = y
        positions[i * 3 + 2] = z
      }
      particles.geometry.attributes.position.needsUpdate = true

      // Pulse nodes.
      defs.forEach((d, idx) => {
        const n = nodes[d.id]
        const s = 1 + Math.sin(elapsed * 2 + idx) * 0.12
        n.userData.glow.scale.setScalar(1.5 * s)
        n.userData.core.rotation.y = elapsed * 0.6
        n.userData.core.rotation.x = elapsed * 0.3
      })

      api.dust.rotation.y = elapsed * 0.02

      // Parallax — gently steer the group and camera by cursor.
      group.rotation.y += (mouse.x * 0.28 - group.rotation.y) * 0.05
      group.rotation.x += (-mouse.y * 0.18 - group.rotation.x) * 0.05
      particleGroup.rotation.copy(group.rotation)
      camera.position.x += (mouse.x * 1.1 - camera.position.x) * 0.04
      camera.position.y += (mouse.y * 0.7 - camera.position.y) * 0.04
      camera.lookAt(0, 0, 0)
    },

    resize({ size, camera }) {
      // Pull camera back a touch on narrow screens so the graph fits.
      const target = size.w < 700 ? 12.5 : size.w < 1100 ? 10.5 : 9
      camera.position.z = target
    },

    dispose() {
      deepDispose(group)
      deepDispose(particleGroup)
      deepDispose(api.dust)
    },
  }

  return api
}
