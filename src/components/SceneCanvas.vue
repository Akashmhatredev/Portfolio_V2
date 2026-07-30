<script setup>
import { ref } from 'vue'
import { useThreeScene } from '@/composables/useThreeScene'
import { useReducedMotion } from '@/composables/useReducedMotion'

const props = defineProps({
  factory: { type: Function, required: true },
  cameraZ: { type: Number, default: 6 },
  fov: { type: Number, default: 55 },
  label: { type: String, default: '3D visualization' },
})

const container = ref(null)
const { reduced } = useReducedMotion()
const { api, getElapsed } = useThreeScene(container, props.factory, {
  reduced,
  cameraZ: props.cameraZ,
  fov: props.fov,
})

// Interactive scenes (the hero field) are driven from the parent section.
defineExpose({ api, getElapsed })
</script>

<template>
  <div
    ref="container"
    class="absolute inset-0 h-full w-full"
    role="img"
    :aria-label="label"
  ></div>
</template>
