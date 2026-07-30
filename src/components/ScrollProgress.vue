<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'

const progress = ref(0)
let ticking = false

const update = () => {
  const h = document.documentElement
  const max = h.scrollHeight - h.clientHeight
  progress.value = max > 0 ? (h.scrollTop || window.scrollY) / max : 0
  ticking = false
}
const onScroll = () => {
  if (!ticking) {
    ticking = true
    requestAnimationFrame(update)
  }
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  update()
})
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))
</script>

<template>
  <div class="fixed left-0 top-0 z-[60] h-0.5 w-full bg-transparent">
    <div
      class="h-full origin-left bg-gradient-to-r from-accent via-accent to-violet shadow-[0_0_12px_rgba(56,189,248,0.7)]"
      :style="{ transform: `scaleX(${progress})` }"
    />
  </div>
</template>
