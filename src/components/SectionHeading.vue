<script setup>
import PlusMark from '@/components/PlusMark.vue'

defineProps({
  index: { type: String, default: '' }, // e.g. "01"
  eyebrow: { type: String, default: '' },
  title: { type: String, required: true },
  align: { type: String, default: 'left' }, // left | center
})
</script>

<template>
  <div
    class="flex flex-col"
    :class="align === 'center' ? 'items-center text-center' : 'items-start'"
  >
    <!-- Metadata row: index · label, separated by a hairline. -->
    <div
      v-if="eyebrow"
      v-reveal="{ y: 16, duration: 600 }"
      class="mb-8 flex w-full items-center gap-4"
      :class="align === 'center' ? 'justify-center' : ''"
    >
      <span v-if="index" class="label-accent">[{{ index }}]</span>
      <span class="label">{{ eyebrow }}</span>
      <span v-if="align !== 'center'" class="h-px flex-1 bg-line" />
      <PlusMark v-if="align !== 'center'" class="text-ink-faint" />
    </div>

    <h2
      v-reveal="{ y: 28, duration: 800, delay: 60 }"
      class="max-w-4xl text-display-sm font-medium text-ink-bright text-balance"
      :class="align === 'center' ? 'mx-auto' : ''"
    >
      <slot name="title">{{ title }}</slot>
    </h2>

    <p
      v-if="$slots.default"
      v-reveal="{ y: 24, duration: 800, delay: 140 }"
      class="mt-6 max-w-2xl text-base leading-relaxed text-ink-dim md:text-lg"
      :class="align === 'center' ? 'mx-auto' : ''"
    >
      <slot />
    </p>
  </div>
</template>
