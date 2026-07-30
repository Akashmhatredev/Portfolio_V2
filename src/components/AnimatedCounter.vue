<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  value: { type: Number, required: true },
  suffix: { type: String, default: '' },
  prefix: { type: String, default: '' },
  duration: { type: Number, default: 1600 },
})

const el = ref(null)
const current = ref(0)
let played = false
let startTs = null
let observer = null

// easeOutExpo for a satisfying settle
const ease = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t))

const step = (ts) => {
  if (startTs === null) startTs = ts
  const p = Math.min((ts - startTs) / props.duration, 1)
  current.value = props.value * ease(p)
  if (p < 1) requestAnimationFrame(step)
  else current.value = props.value
}

const play = () => {
  if (played) return
  played = true
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) current.value = props.value
  else requestAnimationFrame(step)
}

onMounted(() => {
  if (typeof IntersectionObserver === 'undefined') return play()
  observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        play()
        observer.disconnect()
      }
    },
    { threshold: 0.4 }
  )
  observer.observe(el.value)
})

onBeforeUnmount(() => observer?.disconnect())

const display = computed(() => {
  const n = current.value
  return Number.isInteger(props.value) ? Math.round(n).toLocaleString() : n.toFixed(1)
})
</script>

<template>
  <span ref="el" class="tabular-nums">{{ prefix }}{{ display }}{{ suffix }}</span>
</template>
