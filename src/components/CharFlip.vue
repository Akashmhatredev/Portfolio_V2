<script setup>
import { computed } from 'vue'

/**
 * Text whose characters roll up one-by-one on hover, revealing an identical
 * clone underneath. Stagger is per-character, so words read like a flipboard.
 */
const props = defineProps({
  text: { type: String, required: true },
  stagger: { type: Number, default: 22 }, // ms between characters
})

const chars = computed(() => Array.from(props.text))
</script>

<template>
  <span class="flipper relative inline-flex select-none overflow-hidden leading-none">
    <span class="inline-flex" aria-hidden="true">
      <span
        v-for="(c, i) in chars"
        :key="'t' + i"
        class="char char-top"
        :style="{ transitionDelay: i * stagger + 'ms' }"
        >{{ c === ' ' ? ' ' : c }}</span
      >
    </span>
    <span class="pointer-events-none absolute left-0 top-full inline-flex" aria-hidden="true">
      <span
        v-for="(c, i) in chars"
        :key="'b' + i"
        class="char char-btm"
        :style="{ transitionDelay: i * stagger + 'ms' }"
        >{{ c === ' ' ? ' ' : c }}</span
      >
    </span>
    <span class="sr-only">{{ text }}</span>
  </span>
</template>
