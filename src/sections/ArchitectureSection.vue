<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import SectionHeading from '@/components/SectionHeading.vue'
import PlusMark from '@/components/PlusMark.vue'
import { architectureLayers } from '@/data/content'

const active = ref(0)
const rotX = ref(58)
const rotZ = ref(-32)
const dragging = ref(false)
let last = { x: 0, y: 0 }

const onDown = (e) => {
  dragging.value = true
  last = { x: e.clientX ?? e.touches?.[0]?.clientX, y: e.clientY ?? e.touches?.[0]?.clientY }
}
const onMove = (e) => {
  if (!dragging.value) return
  const x = e.clientX ?? e.touches?.[0]?.clientX
  const y = e.clientY ?? e.touches?.[0]?.clientY
  rotZ.value += (x - last.x) * 0.4
  rotX.value = Math.min(80, Math.max(20, rotX.value - (y - last.y) * 0.3))
  last = { x, y }
}
const onUp = () => (dragging.value = false)

onMounted(() => {
  window.addEventListener('pointermove', onMove, { passive: true })
  window.addEventListener('pointerup', onUp)
})
onBeforeUnmount(() => {
  window.removeEventListener('pointermove', onMove)
  window.removeEventListener('pointerup', onUp)
})
</script>

<template>
  <section id="architecture" class="relative overflow-hidden border-t border-line py-24 md:py-32">
    <div class="container-wide relative z-10">
      <SectionHeading index="06" eyebrow="Architecture" title="The full stack, one system.">
        How I think about a production platform — from the pixels a user touches
        to the cloud it runs on. Drag to rotate the stack; pick a layer to inspect it.
      </SectionHeading>

      <div class="mt-16 grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
        <!-- Exploded CSS-3D stack -->
        <div
          class="scene relative flex min-h-[440px] cursor-grab select-none items-center justify-center border border-line bg-surface/50 md:min-h-[540px]"
          :class="dragging ? 'cursor-grabbing' : ''"
          @pointerdown="onDown"
          role="group"
          aria-label="Interactive architecture stack. Drag to rotate."
        >
          <div class="pointer-events-none absolute inset-0 bg-grid opacity-60" />

          <div class="stack" :style="{ transform: `rotateX(${rotX}deg) rotateZ(${rotZ}deg)` }">
            <button
              v-for="(l, i) in architectureLayers"
              :key="l.key"
              class="layer"
              :class="active === i ? 'layer--active' : ''"
              :style="{ transform: `translateZ(${(architectureLayers.length - 1 - i) * 46}px)` }"
              @click.stop="active = i"
              @pointerdown.stop
            >
              <span class="layer__label">{{ l.label }}</span>
            </button>
          </div>

          <div class="pointer-events-none absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2">
            <PlusMark class="text-ink-faint" :size="9" />
            <span class="label">Drag to rotate</span>
          </div>
        </div>

        <!-- Layer index -->
        <div class="border-t border-line">
          <button
            v-for="(l, i) in architectureLayers"
            :key="l.key"
            class="group flex w-full items-center gap-5 border-b border-line py-5 text-left transition-colors duration-500"
            :class="active === i ? 'bg-surface' : 'hover:bg-surface/60'"
            @click="active = i"
          >
            <span
              class="label w-8 shrink-0 transition-colors duration-300"
              :class="active === i ? 'text-accent' : ''"
              >{{ String(i + 1).padStart(2, '0') }}</span
            >
            <span class="min-w-0 flex-1">
              <span
                class="block font-display text-lg font-medium transition-colors duration-300"
                :class="active === i ? 'text-accent' : 'text-ink-bright'"
                >{{ l.label }}</span
              >
              <span class="mt-1 block text-sm text-ink-dim">{{ l.desc }}</span>
            </span>
            <span
              class="h-1.5 w-1.5 shrink-0 rounded-full transition-colors duration-300"
              :class="active === i ? 'bg-accent' : 'bg-line-strong'"
            />
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.scene {
  perspective: 1200px;
}
.stack {
  position: relative;
  width: 260px;
  height: 170px;
  transform-style: preserve-3d;
  transition: transform 0.15s ease-out;
}
.layer {
  position: absolute;
  inset: 0;
  background: rgba(19, 20, 21, 0.72);
  border: 1px solid #2f323b;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: border-color 0.3s ease, background 0.3s ease;
  backdrop-filter: blur(3px);
}
.layer__label {
  font-family: 'Martian Mono Variable', ui-monospace, monospace;
  font-size: 10px;
  font-weight: 300;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #d2d2d2;
}
.layer--active {
  border-color: #ff4b2f;
  background: rgba(255, 75, 47, 0.1);
}
.layer--active .layer__label {
  color: #ff6b50;
}
@media (prefers-reduced-motion: reduce) {
  .stack {
    transition: none;
  }
}
</style>
