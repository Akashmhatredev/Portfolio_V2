<script setup>
/** Small crosshair tick used to mark the corners of framed blocks. */
defineProps({ size: { type: Number, default: 11 } })
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 13 13"
    fill="none"
    aria-hidden="true"
    class="block"
  >
    <line x1="6.5" y1="0" x2="6.5" y2="13" stroke="currentColor" stroke-width="1" />
    <line x1="0" y1="6.5" x2="13" y2="6.5" stroke="currentColor" stroke-width="1" />
  </svg>
</template>
