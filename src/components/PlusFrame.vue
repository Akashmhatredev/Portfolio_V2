<script setup>
import PlusMark from '@/components/PlusMark.vue'

/** Wraps a block and pins a crosshair tick to each of its four corners. */
defineProps({ offset: { type: String, default: '-5px' } })
</script>

<template>
  <div class="relative">
    <PlusMark
      class="pointer-events-none absolute z-10 text-ink-faint"
      :style="{ top: offset, left: offset }"
    />
    <PlusMark
      class="pointer-events-none absolute z-10 text-ink-faint"
      :style="{ top: offset, right: offset }"
    />
    <PlusMark
      class="pointer-events-none absolute z-10 text-ink-faint"
      :style="{ bottom: offset, left: offset }"
    />
    <PlusMark
      class="pointer-events-none absolute z-10 text-ink-faint"
      :style="{ bottom: offset, right: offset }"
    />
    <slot />
  </div>
</template>
