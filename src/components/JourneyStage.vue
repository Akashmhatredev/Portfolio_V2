<script setup>
import { ref, shallowRef, computed } from 'vue'
import { useThreeScene } from '@/composables/useThreeScene'
import { useJourneyProgress } from '@/composables/useJourneyProgress'
import { createJourneyScene } from '@/three/JourneyScene'

/**
 * The persistent 3D stage the whole page scrolls through.
 *
 * Sits behind the content on its own layer (z-index −5) and never takes
 * pointer events, so every existing interaction — nav, accordions, the case
 * study overlay, the hero's hold-to-blast field — behaves exactly as before.
 *
 * The small readout in the corner names what the character is doing and how
 * much of the career it has collected. It is decorative and aria-hidden: the
 * sections themselves remain the accessible source of truth.
 */

const container = ref(null)
const state = shallowRef({ caption: '', stageId: 'hero', collected: 0, total: 0 })

// A frozen character while the reader scrolls past would read as broken rather
// than as "reduced", so the journey opts out entirely here and the page keeps
// its existing flat presentation.
const prefersReduced =
  typeof window !== 'undefined' &&
  !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const active = !prefersReduced

// Coarse capability tier — thins the ambient particle budget on low-core or
// low-memory devices before anything is built.
const quality = (() => {
  if (typeof navigator === 'undefined') return 'high'
  const cores = navigator.hardwareConcurrency || 8
  const mem = navigator.deviceMemory || 8
  return cores <= 4 || mem <= 4 ? 'low' : 'high'
})()

if (active) {
  const factory = createJourneyScene({
    quality,
    onState: (s) => (state.value = s),
  })

  // `reduced` is false by construction here — the whole stage is skipped above
  // when the user prefers reduced motion.
  const { api } = useThreeScene(container, factory, {
    reduced: ref(false),
    fov: 42,
    cameraZ: 8,
  })

  useJourneyProgress({
    onProgress: (t) => api.value?.setStageT(t),
    onPreload: (i) => api.value?.preload(i),
  })
}

const pad = (n) => String(n).padStart(2, '0')
const ratio = computed(() =>
  state.value.total ? state.value.collected / state.value.total : 0
)
</script>

<template>
  <template v-if="active">
    <!-- Behind the copy, above the page ground. Never interactive. -->
    <div
      ref="container"
      aria-hidden="true"
      class="pointer-events-none fixed inset-0 -z-[5] h-full w-full"
    />

    <!-- Journey readout -->
    <div
      v-if="state.caption"
      aria-hidden="true"
      class="pointer-events-none fixed bottom-5 right-5 z-[45] hidden select-none md:block"
    >
      <div class="border border-line bg-ground/70 px-4 py-3 backdrop-blur-sm">
        <p class="flex items-center gap-2.5 font-mono text-[9px] uppercase tracking-label text-ink-bright">
          <span class="relative flex h-1.5 w-1.5">
            <span class="absolute inline-flex h-full w-full animate-blink rounded-full bg-accent" />
            <span class="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
          </span>
          {{ state.caption }}
        </p>

        <div class="mt-3 flex items-center gap-3">
          <span class="h-px w-24 bg-line">
            <span
              class="block h-px origin-left bg-accent transition-transform duration-500 ease-studio"
              :style="{ transform: `scaleX(${ratio})` }"
            />
          </span>
          <span class="font-mono text-[9px] uppercase tracking-label text-ink-dim">
            {{ pad(state.collected) }} / {{ pad(state.total) }} equipped
          </span>
        </div>
      </div>
    </div>
  </template>
</template>
