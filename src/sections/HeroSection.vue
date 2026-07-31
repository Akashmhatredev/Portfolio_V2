<script setup>
import { ref, onBeforeUnmount } from 'vue'
import SceneCanvas from '@/components/SceneCanvas.vue'
import CharFlip from '@/components/CharFlip.vue'
import PlusMark from '@/components/PlusMark.vue'
import AnimatedCounter from '@/components/AnimatedCounter.vue'
import { createBlastScene } from '@/three/BlastScene'
import { profile, heroStats } from '@/data/content'

defineProps({ scrollTo: { type: Function, required: true } })

const sceneRef = ref(null)
const charge = ref(0)
const fired = ref(false)

const HOLD_MS = 900
let holding = false
let raf = null
let startedAt = 0
let firedTimer

const scene = () => {
  const s = sceneRef.value
  if (!s) return null
  // defineExpose unwraps refs, but guard for both shapes.
  return s.api?.value ?? s.api ?? null
}

const tick = () => {
  const p = Math.min((performance.now() - startedAt) / HOLD_MS, 1)
  charge.value = p
  scene()?.setCharge?.(p)
  raf = requestAnimationFrame(tick)
}

const fire = () => {
  const s = sceneRef.value
  scene()?.blast?.(s?.getElapsed?.() ?? 0)
  fired.value = true
  clearTimeout(firedTimer)
  firedTimer = setTimeout(() => (fired.value = false), 1400)
}

const onDown = (e) => {
  // Let real controls do their job; everything else charges the field.
  if (e.target.closest?.('a, button:not([data-blast])')) return
  if (holding) return
  holding = true
  startedAt = performance.now()
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(tick)
}

const onUp = () => {
  if (!holding) return
  holding = false
  cancelAnimationFrame(raf)
  if (charge.value > 0.12) fire()
  charge.value = 0
  scene()?.setCharge?.(0)
}

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  clearTimeout(firedTimer)
})

// Circumference of the r=15 progress ring.
const RING = 2 * Math.PI * 15
</script>

<template>
  <section
    id="hero"
    class="relative flex min-h-[100svh] select-none flex-col justify-between overflow-hidden pb-8 pt-28 md:pt-32"
    @pointerdown="onDown"
    @pointerup="onUp"
    @pointercancel="onUp"
    @pointerleave="onUp"
  >
    <SceneCanvas
      ref="sceneRef"
      :factory="createBlastScene"
      label="Interactive particle field — hold to trigger a blast"
    />

    <!-- Legibility wash. Directional rather than radial: the headline needs the
         field behind it knocked down, but a symmetric wash also buries the 3D
         character on the right. This darkens the copy side and clears the
         right third, then a soft vertical vignette ties the frame together. -->
    <div
      class="pointer-events-none absolute inset-0"
      style="background: linear-gradient(100deg, rgba(4,5,8,0.86) 0%, rgba(4,5,8,0.72) 32%, rgba(4,5,8,0.34) 58%, rgba(4,5,8,0.04) 78%)"
    />
    <div
      class="pointer-events-none absolute inset-0"
      style="background: radial-gradient(120% 100% at 50% 40%, transparent 45%, rgba(4,5,8,0.42) 100%)"
    />
    <div class="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-ground to-transparent" />
    <div class="pointer-events-none absolute inset-0 bg-grid opacity-40" />

    <!-- Top metadata strip -->
    <div class="container-wide relative z-10">
      <div
        v-reveal="{ y: 16, duration: 700 }"
        class="flex items-start justify-between gap-6 border-b border-line pb-5"
      >
        <div class="flex items-center gap-3">
          <span class="relative flex h-1.5 w-1.5">
            <span class="absolute inline-flex h-full w-full animate-blink rounded-full bg-accent" />
            <span class="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
          </span>
          <span class="label">Available for work</span>
        </div>
        <div class="hidden items-center gap-3 sm:flex">
          <span class="label">{{ profile.location }}</span>
          <PlusMark class="text-ink-faint" />
          <span class="label">Est. 2021</span>
        </div>
      </div>
    </div>

    <!-- Headline -->
    <div class="container-wide relative z-10 flex-1 py-10 md:py-14">
      <h1 class="text-display font-medium text-ink-bright">
        <span v-reveal="{ y: 40, duration: 900, delay: 120 }" class="block">Systems built</span>
        <span v-reveal="{ y: 40, duration: 900, delay: 240 }" class="block">
          to <span class="editorial text-accent">carry</span> weight.
        </span>
      </h1>

      <div class="mt-10 grid gap-10 md:mt-14 md:grid-cols-12 md:items-end">
        <div v-reveal="{ y: 24, duration: 800, delay: 420 }" class="md:col-span-7 lg:col-span-6">
          <p class="max-w-xl text-base leading-relaxed text-ink-dim md:text-lg">
            {{ profile.tagline }}
          </p>
          <div class="mt-8 flex flex-wrap items-center gap-3">
            <button class="btn btn-solid" @click="scrollTo('#projects')">
              <CharFlip text="View the work" />
              <span aria-hidden="true">↗</span>
            </button>
            <a :href="profile.resume" download class="btn">
              <CharFlip text="Résumé" />
              <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>

        <!-- Hold-to-blast dial -->
        <div
          v-reveal="{ y: 24, duration: 800, delay: 540 }"
          class="md:col-span-5 md:flex md:justify-end lg:col-span-6"
        >
          <!-- Dial leads on mobile so the copy still reads left-to-right. -->
          <div class="flex flex-row-reverse items-center justify-end gap-4 md:flex-row">
            <div class="md:text-right">
              <p class="font-mono text-[10px] uppercase tracking-label text-ink-bright">
                {{ fired ? 'Nice.' : 'Hold to blast' }}
              </p>
              <p class="mt-1.5 max-w-[15rem] text-xs leading-relaxed text-ink-faint">
                Press and hold anywhere to charge the field.
              </p>
            </div>
            <button
              data-blast
              type="button"
              class="group relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-line-strong transition-colors duration-300 hover:border-accent"
              aria-label="Hold to charge and release to blast the particle field"
              @keydown.space.prevent="fire"
              @keydown.enter.prevent="fire"
            >
              <svg class="absolute inset-0 -rotate-90" viewBox="0 0 34 34" aria-hidden="true">
                <circle
                  cx="17"
                  cy="17"
                  r="15"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  class="text-accent transition-[stroke-dashoffset] duration-75"
                  :stroke-dasharray="RING"
                  :stroke-dashoffset="RING * (1 - charge)"
                />
              </svg>
              <span
                class="h-2 w-2 rounded-full bg-accent transition-transform duration-300"
                :style="{ transform: `scale(${1 + charge * 1.8})` }"
              />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Stats rail -->
    <div class="container-wide relative z-10">
      <dl
        v-reveal="{ y: 20, duration: 800, delay: 620 }"
        class="grid grid-cols-2 border-t border-line md:grid-cols-4"
      >
        <div
          v-for="(s, i) in heroStats"
          :key="s.label"
          class="border-b border-line px-1 py-5 md:border-b-0"
          :class="i > 0 ? 'md:border-l md:border-line md:pl-6' : ''"
        >
          <dt class="font-display text-3xl font-medium text-ink-bright md:text-4xl">
            <AnimatedCounter :value="s.value" :suffix="s.suffix" />
          </dt>
          <dd class="mt-2 label">{{ s.label }}</dd>
        </div>
      </dl>
    </div>

    <!-- Scroll cue -->
    <button
      class="absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 items-center gap-2 text-ink-faint transition-colors hover:text-accent xl:flex"
      @click="scrollTo('#about')"
      aria-label="Scroll to about"
    >
      <span class="font-mono text-[9px] uppercase tracking-label">Scroll</span>
      <span class="h-px w-8 bg-current" />
    </button>
  </section>
</template>
