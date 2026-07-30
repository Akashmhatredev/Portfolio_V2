<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'

// A soft accent spotlight that trails the cursor. Fine-pointer devices only.
const x = ref(-500)
const y = ref(-500)
const tx = ref(-500)
const ty = ref(-500)
const active = ref(false)
let raf = null

const onMove = (e) => {
  tx.value = e.clientX
  ty.value = e.clientY
  active.value = true
}

const loop = () => {
  x.value += (tx.value - x.value) * 0.18
  y.value += (ty.value - y.value) * 0.18
  raf = requestAnimationFrame(loop)
}

let enabled = false
onMounted(() => {
  const fine = window.matchMedia?.('(pointer: fine)').matches
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (!fine || reduced) return
  enabled = true
  window.addEventListener('pointermove', onMove, { passive: true })
  raf = requestAnimationFrame(loop)
})
onBeforeUnmount(() => {
  if (!enabled) return
  window.removeEventListener('pointermove', onMove)
  if (raf) cancelAnimationFrame(raf)
})
</script>

<template>
  <div
    v-if="active"
    aria-hidden="true"
    class="pointer-events-none fixed z-[55] hidden h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full md:block"
    :style="{
      left: x + 'px',
      top: y + 'px',
      background: 'radial-gradient(circle, rgba(56,189,248,0.10), transparent 62%)',
    }"
  />
</template>
