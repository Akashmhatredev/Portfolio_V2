<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import PlusMark from '@/components/PlusMark.vue'

const emit = defineEmits(['done'])

const BELTS = 10
const TAGLINE = ['Architect', 'Build', 'Scale']

const pct = ref(0)
const wiping = ref(false) // belts sliding up
const done = ref(false) // overlay removed from the DOM
let fallback
let wipeTimer

// Three reels — hundreds, tens, units — each scrolled to its digit.
const digits = computed(() => String(Math.min(pct.value, 100)).padStart(3, '0').split('').map(Number))

const finish = () => {
  if (wiping.value) return
  pct.value = 100
  wiping.value = true
  document.documentElement.classList.remove('lenis-stopped')
  emit('done')
  // Let the belt wipe play out before unmounting.
  wipeTimer = setTimeout(() => (done.value = true), 1100)
}

onMounted(() => {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const total = reduced ? 300 : 1800
  const start = performance.now()

  const tick = (t) => {
    const p = Math.min((t - start) / total, 1)
    // Ease-out so the count decelerates into 100.
    pct.value = Math.round((1 - Math.pow(1 - p, 3)) * 100)
    if (p < 1) requestAnimationFrame(tick)
    else setTimeout(finish, 260)
  }
  requestAnimationFrame(tick)

  // Safety net: never let the overlay outlive this window, even if RAF or
  // timers get throttled in a backgrounded tab.
  fallback = setTimeout(finish, total + 1200)
})

onBeforeUnmount(() => {
  clearTimeout(fallback)
  clearTimeout(wipeTimer)
})
</script>

<template>
  <div
    v-if="!done"
    class="fixed inset-0 z-[100] overflow-hidden"
    :class="wiping ? 'pointer-events-none' : ''"
    role="status"
    aria-live="polite"
  >
    <!-- Belts: vertical panels that retract upward, staggered left to right. -->
    <div class="absolute inset-0 flex">
      <div
        v-for="n in BELTS"
        :key="n"
        class="h-full flex-1 bg-ground transition-transform duration-[900ms] ease-wipe will-anim"
        :class="wiping ? '-translate-y-full' : 'translate-y-0'"
        :style="{ transitionDelay: (wiping ? (BELTS - n) * 38 : 0) + 'ms' }"
      />
    </div>

    <!-- Centre stack -->
    <div
      class="absolute inset-0 flex flex-col items-center justify-center gap-8 transition-opacity duration-300"
      :class="wiping ? 'opacity-0' : 'opacity-100'"
    >
      <!-- Monogram inside a ticked frame -->
      <div class="relative">
        <PlusMark class="absolute -left-2 -top-2 text-ink-faint" />
        <PlusMark class="absolute -right-2 -top-2 text-ink-faint" />
        <PlusMark class="absolute -bottom-2 -left-2 text-ink-faint" />
        <PlusMark class="absolute -bottom-2 -right-2 text-ink-faint" />
        <div
          class="flex h-24 w-24 items-center justify-center border border-line bg-surface"
        >
          <span class="font-display text-4xl font-medium tracking-tightest text-ink-bright">
            AM<span class="text-accent">.</span>
          </span>
        </div>
        <!-- Sweep of the accent line filling with progress -->
        <div class="absolute -bottom-px left-0 h-px w-full bg-line">
          <div
            class="h-full bg-accent transition-[width] duration-150 ease-linear"
            :style="{ width: pct + '%' }"
          />
        </div>
      </div>

      <div class="flex items-center gap-3">
        <template v-for="(w, i) in TAGLINE" :key="w">
          <span class="label text-ink-soft">{{ w }}</span>
          <span v-if="i < TAGLINE.length - 1" class="text-[8px] text-accent">✳</span>
        </template>
      </div>

      <!-- Slot-reel counter -->
      <div class="flex items-end gap-0.5 font-mono text-2xl font-light text-ink-bright">
        <div v-for="(d, i) in digits" :key="i" class="h-[1.1em] w-[0.72em] overflow-hidden">
          <div
            class="transition-transform duration-500 ease-studio will-anim"
            :style="{ transform: `translate3d(0, -${d * 1.1}em, 0)` }"
          >
            <div v-for="n in 10" :key="n" class="flex h-[1.1em] items-center justify-center">
              {{ n - 1 }}
            </div>
          </div>
        </div>
        <span class="pb-0.5 text-sm text-accent">%</span>
      </div>
    </div>
  </div>
</template>
