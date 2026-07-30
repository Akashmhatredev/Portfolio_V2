<script setup>
/**
 * Seamless horizontal marquee. The track holds the item list twice, so a
 * -50% translate loops without a seam. Pauses on hover.
 */
defineProps({
  items: { type: Array, required: true },
  reverse: { type: Boolean, default: false },
  duration: { type: Number, default: 38 }, // seconds per loop
  separator: { type: String, default: '✳' },
})
</script>

<template>
  <div class="group relative overflow-hidden mask-fade-x">
    <div
      class="flex w-max will-anim group-hover:[animation-play-state:paused]"
      :class="reverse ? 'animate-marquee-rev' : 'animate-marquee'"
      :style="{ animationDuration: duration + 's' }"
    >
      <div v-for="copy in 2" :key="copy" class="flex shrink-0 items-center" aria-hidden="copy === 2">
        <div v-for="(item, i) in items" :key="i" class="flex shrink-0 items-center">
          <span class="whitespace-nowrap"><slot :item="item">{{ item }}</slot></span>
          <span class="mx-6 text-accent md:mx-10">{{ separator }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
