import { makeGlowTexture, deepDispose } from './helpers'

/**
 * ABOUT — Technology Neural Network.
 * A cloud of technology nodes wired to their nearest neighbours. Connections
 * breathe and data-pulses travel across the mesh. Reacts to the cursor.
 */
export function createNeuralScene(THREE) {
  const group = new THREE.Group()
  const NODE_COUNT = 26
  const nodes = []
  let nodePoints, linesObj, pulseData, pulsePositions, pulses

  // Mostly neutral so the network reads as structure, with ember as punctuation.
  const palette = ['#D2D2D2', '#8A8C93', '#FF4B2F', '#C3C3C3', '#6E7178']

  const api = {
    init({ scene, camera }) {
      // Distribute nodes on a fuzzy sphere (Fibonacci-ish) for even coverage.
      const R = 4.2
      const npos = new Float32Array(NODE_COUNT * 3)
      const ncol = new Float32Array(NODE_COUNT * 3)
      for (let i = 0; i < NODE_COUNT; i++) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / NODE_COUNT)
        const theta = Math.PI * (1 + Math.sqrt(5)) * i
        const r = R * (0.7 + Math.random() * 0.4)
        const x = r * Math.sin(phi) * Math.cos(theta)
        const y = r * Math.sin(phi) * Math.sin(theta) * 0.7
        const z = r * Math.cos(phi)
        nodes.push({ base: new THREE.Vector3(x, y, z), phase: Math.random() * Math.PI * 2 })
        npos.set([x, y, z], i * 3)
        const c = new THREE.Color(palette[i % palette.length])
        ncol.set([c.r, c.g, c.b], i * 3)
      }

      const ngeo = new THREE.BufferGeometry()
      ngeo.setAttribute('position', new THREE.BufferAttribute(npos, 3))
      ngeo.setAttribute('color', new THREE.BufferAttribute(ncol, 3))
      nodePoints = new THREE.Points(
        ngeo,
        new THREE.PointsMaterial({
          size: 0.42,
          map: makeGlowTexture('#ffffff'),
          vertexColors: true,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
      group.add(nodePoints)

      // Connect each node to a few nearest neighbours.
      const edgeSet = new Set()
      const edges = []
      for (let i = 0; i < NODE_COUNT; i++) {
        const dists = []
        for (let j = 0; j < NODE_COUNT; j++) {
          if (i === j) continue
          dists.push([j, nodes[i].base.distanceToSquared(nodes[j].base)])
        }
        dists.sort((a, b) => a[1] - b[1])
        for (let k = 0; k < 3; k++) {
          const j = dists[k][0]
          const key = i < j ? `${i}-${j}` : `${j}-${i}`
          if (!edgeSet.has(key)) {
            edgeSet.add(key)
            edges.push([i, j])
          }
        }
      }
      api.edges = edges

      const lpos = new Float32Array(edges.length * 6)
      edges.forEach((e, idx) => {
        const a = nodes[e[0]].base
        const b = nodes[e[1]].base
        lpos.set([a.x, a.y, a.z, b.x, b.y, b.z], idx * 6)
      })
      const lgeo = new THREE.BufferGeometry()
      lgeo.setAttribute('position', new THREE.BufferAttribute(lpos, 3))
      linesObj = new THREE.LineSegments(
        lgeo,
        new THREE.LineBasicMaterial({
          color: '#FF4B2F',
          transparent: true,
          opacity: 0.16,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
      group.add(linesObj)

      // Pulses traveling along a subset of edges.
      const PULSES = Math.min(24, edges.length)
      pulsePositions = new Float32Array(PULSES * 3)
      pulseData = []
      for (let i = 0; i < PULSES; i++) {
        pulseData.push({
          edge: Math.floor((i / PULSES) * edges.length),
          t: Math.random(),
          speed: 0.15 + Math.random() * 0.25,
        })
      }
      const pgeo = new THREE.BufferGeometry()
      pgeo.setAttribute('position', new THREE.BufferAttribute(pulsePositions, 3))
      pulses = new THREE.Points(
        pgeo,
        new THREE.PointsMaterial({
          size: 0.26,
          map: makeGlowTexture('#FF6B50'),
          color: '#FF6B50',
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
      group.add(pulses)

      scene.add(group)
      camera.position.set(0, 0, 11)
    },

    update({ elapsed, mouse }) {
      // Gentle node breathing.
      const posAttr = nodePoints.geometry.attributes.position
      for (let i = 0; i < NODE_COUNT; i++) {
        const n = nodes[i]
        const b = n.base
        posAttr.array[i * 3] = b.x + Math.sin(elapsed * 0.6 + n.phase) * 0.14
        posAttr.array[i * 3 + 1] = b.y + Math.cos(elapsed * 0.5 + n.phase) * 0.14
        posAttr.array[i * 3 + 2] = b.z
      }
      posAttr.needsUpdate = true

      // Advance pulses.
      for (let i = 0; i < pulseData.length; i++) {
        const p = pulseData[i]
        p.t += p.speed * 0.016
        if (p.t > 1) {
          p.t = 0
          p.edge = Math.floor(Math.random() * api.edges.length)
        }
        const e = api.edges[p.edge]
        const a = nodes[e[0]].base
        const b = nodes[e[1]].base
        pulsePositions[i * 3] = a.x + (b.x - a.x) * p.t
        pulsePositions[i * 3 + 1] = a.y + (b.y - a.y) * p.t
        pulsePositions[i * 3 + 2] = a.z + (b.z - a.z) * p.t
      }
      pulses.geometry.attributes.position.needsUpdate = true

      // Slow auto-rotation + cursor parallax.
      group.rotation.y += 0.0016
      group.rotation.x += (mouse.y * 0.25 - group.rotation.x) * 0.04
      group.rotation.y += (mouse.x * 0.001)
      linesObj.material.opacity = 0.12 + Math.sin(elapsed * 1.5) * 0.05
    },

    resize({ size, camera }) {
      camera.position.z = size.w < 768 ? 14 : 11
    },

    dispose() {
      deepDispose(group)
    },
  }

  return api
}
