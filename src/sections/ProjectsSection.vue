<script setup>
import { ref, watch, onBeforeUnmount } from 'vue'
import SceneCanvas from '@/components/SceneCanvas.vue'
import SectionHeading from '@/components/SectionHeading.vue'
import PlusMark from '@/components/PlusMark.vue'
import CharFlip from '@/components/CharFlip.vue'
import { createGalaxyScene } from '@/three/GalaxyScene'
import { projects } from '@/data/content'

const selected = ref(null)
const hovered = ref(-1)

const open = (p) => (selected.value = p)
const close = () => (selected.value = null)

const onKey = (e) => {
  if (e.key === 'Escape') close()
}

watch(selected, (v) => {
  if (typeof document === 'undefined') return
  document.body.style.overflow = v ? 'hidden' : ''
  if (v) window.addEventListener('keydown', onKey)
  else window.removeEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  document.body.style.overflow = ''
  window.removeEventListener('keydown', onKey)
})

const caseFields = [
  { key: 'problem', label: 'Problem' },
  { key: 'architecture', label: 'Architecture' },
  { key: 'challenges', label: 'Challenges' },
  { key: 'solution', label: 'Solution' },
]
</script>

<template>
  <section id="projects" class="relative overflow-hidden border-t border-line py-24 md:py-32">
    <div class="absolute inset-0 opacity-60">
      <SceneCanvas :factory="createGalaxyScene" label="Orbiting field of featured projects" />
    </div>
    <div class="pointer-events-none absolute inset-0 bg-gradient-to-b from-ground/90 via-ground/35 to-ground/90" />

    <div class="container-wide relative z-10">
      <SectionHeading index="04" eyebrow="Selected work" title="Four platforms. Four hard problems.">
        Every one of these shipped to production. Open a project to walk through
        the problem, the architecture, the hard parts and the impact.
      </SectionHeading>

      <!-- Work index -->
      <div class="mt-16 border-t border-line">
        <button
          v-for="(p, i) in projects"
          :key="p.id"
          v-reveal="{ y: 20, duration: 700, delay: i * 80 }"
          class="group relative block w-full border-b border-line py-8 text-left md:py-10"
          @click="open(p)"
          @mouseenter="hovered = i"
          @mouseleave="hovered = -1"
          @focus="hovered = i"
          @blur="hovered = -1"
        >
          <!-- Accent wash sweeping in from the left on hover -->
          <span
            class="pointer-events-none absolute inset-y-0 left-0 -z-0 w-full origin-left scale-x-0 bg-surface transition-transform duration-700 ease-studio group-hover:scale-x-100"
          />

          <div class="relative flex items-center gap-5 px-2 md:gap-8 md:px-4">
            <span class="label w-10 shrink-0 md:w-16">0{{ i + 1 }}</span>

            <div class="min-w-0 flex-1">
              <h3
                class="font-display text-3xl font-medium tracking-tight transition-all duration-500 ease-studio group-hover:translate-x-2 md:text-5xl"
                :class="hovered === i ? 'text-accent' : 'text-ink-bright'"
              >
                {{ p.name }}
              </h3>
              <p
                class="mt-2 max-w-lg text-sm leading-relaxed text-ink-dim transition-transform duration-500 ease-studio group-hover:translate-x-2"
              >
                {{ p.tagline }}
              </p>
            </div>

            <div class="hidden w-56 shrink-0 flex-wrap gap-2 lg:flex">
              <span v-for="f in p.features.slice(0, 3)" :key="f" class="chip">{{ f }}</span>
            </div>

            <span class="label hidden shrink-0 xl:block">{{ p.category }}</span>

            <span
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-all duration-500 ease-studio"
              :class="
                hovered === i
                  ? 'rotate-45 border-accent bg-accent text-white'
                  : 'border-line text-ink-dim'
              "
              aria-hidden="true"
              >↗</span
            >
          </div>
        </button>
      </div>

      <p v-reveal="{ y: 16, duration: 700 }" class="mt-8 label">
        Press a row to open the full case study
      </p>
    </div>

    <!-- Case study overlay -->
    <transition
      enter-active-class="transition duration-300"
      enter-from-class="opacity-0"
      leave-active-class="transition duration-200"
      leave-to-class="opacity-0"
    >
      <div
        v-if="selected"
        class="fixed inset-0 z-[95] flex items-end justify-center bg-ground/80 backdrop-blur-md sm:items-center sm:p-6"
        @click.self="close"
      >
        <transition
          appear
          enter-active-class="transition duration-500 ease-studio"
          enter-from-class="opacity-0 translate-y-10"
        >
          <div
            role="dialog"
            aria-modal="true"
            :aria-label="selected.name + ' case study'"
            class="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto border border-line bg-surface"
          >
            <!-- Sticky header -->
            <div
              class="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-surface/95 px-6 py-5 backdrop-blur md:px-10"
            >
              <div>
                <p class="label-accent">{{ selected.category }}</p>
                <h3 class="mt-3 font-display text-3xl font-medium text-ink-bright md:text-5xl">
                  {{ selected.name }}
                </h3>
              </div>
              <button
                class="flex h-10 w-10 shrink-0 items-center justify-center border border-line text-ink-dim transition-colors duration-300 hover:border-accent hover:text-accent"
                @click="close"
                aria-label="Close case study"
              >
                <PlusMark class="rotate-45" :size="14" />
              </button>
            </div>

            <div class="px-6 py-8 md:px-10 md:py-10">
              <p class="max-w-2xl text-lg text-ink-dim">{{ selected.tagline }}</p>

              <!-- Impact metrics -->
              <div class="mt-10 grid border-y border-line sm:grid-cols-3">
                <div
                  v-for="(m, mi) in selected.impact"
                  :key="m.label"
                  class="border-b border-line py-6 sm:border-b-0"
                  :class="mi > 0 ? 'sm:border-l sm:border-line sm:pl-6' : ''"
                >
                  <div class="font-display text-3xl font-medium text-accent md:text-4xl">
                    {{ m.value }}
                  </div>
                  <div class="mt-2 label">{{ m.label }}</div>
                </div>
              </div>

              <!-- Narrative -->
              <div class="mt-10 space-y-10">
                <div v-for="f in caseFields" :key="f.key" class="grid gap-3 md:grid-cols-[9rem_1fr] md:gap-8">
                  <h4 class="label pt-1">{{ f.label }}</h4>
                  <p class="text-sm leading-relaxed text-ink-dim md:text-base">
                    {{ selected[f.key] }}
                  </p>
                </div>

                <div class="grid gap-3 border-t border-line pt-8 md:grid-cols-[9rem_1fr] md:gap-8">
                  <h4 class="label pt-1">Stack</h4>
                  <div class="flex flex-wrap gap-2">
                    <span v-for="t in selected.stack" :key="t" class="chip">{{ t }}</span>
                  </div>
                </div>
              </div>

              <button class="btn mt-10" @click="close">
                <CharFlip text="Close" />
              </button>
            </div>
          </div>
        </transition>
      </div>
    </transition>
  </section>
</template>
