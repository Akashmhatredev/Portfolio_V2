<script setup>
import { ref } from 'vue'

/**
 * Pill CTA that drifts toward the cursor. The fill sweeps up from the bottom
 * on hover (see `.btn` in style.css).
 */
const props = defineProps({
  as: { type: String, default: 'a' },
  href: { type: String, default: undefined },
  variant: { type: String, default: 'outline' }, // outline | solid | bare
  strength: { type: Number, default: 0.22 },
})

const el = ref(null)
const tx = ref(0)
const ty = ref(0)

const onMove = (e) => {
  const node = el.value
  if (!node || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  const r = node.getBoundingClientRect()
  tx.value = (e.clientX - (r.left + r.width / 2)) * props.strength
  ty.value = (e.clientY - (r.top + r.height / 2)) * props.strength
}
const reset = () => {
  tx.value = 0
  ty.value = 0
}

const variants = {
  outline: 'btn',
  solid: 'btn btn-solid',
  bare: 'btn border-transparent px-0 hover:border-transparent',
}
</script>

<template>
  <component
    :is="as"
    ref="el"
    :href="href"
    :class="variants[variant]"
    :style="{
      transform: `translate3d(${tx}px, ${ty}px, 0)`,
      transition: tx === 0 && ty === 0 ? 'transform .5s cubic-bezier(.22,1,.36,1), color .5s, border-color .5s' : 'color .5s, border-color .5s',
    }"
    @pointermove="onMove"
    @pointerleave="reset"
  >
    <span class="flex items-center gap-2"><slot /></span>
  </component>
</template>
