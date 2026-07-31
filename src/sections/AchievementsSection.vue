<script setup>
import AnimatedCounter from '@/components/AnimatedCounter.vue'
import PlusMark from '@/components/PlusMark.vue'
import { achievements } from '@/data/content'
</script>

<template>
  <!-- id anchors this section to the journey's achievement-summit station. -->
  <section id="achievements" class="relative border-t border-line py-24 md:py-32">
    <div class="pointer-events-none absolute inset-0 bg-dots opacity-30" />

    <div class="container-wide relative z-10">
      <div class="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p v-reveal="{ y: 16, duration: 600 }" class="label mb-8 flex items-center gap-4">
            <span class="text-accent">[ 08 ]</span> Key facts
            <PlusMark class="text-ink-faint" />
          </p>
          <h2
            v-reveal="{ y: 28, duration: 800, delay: 60 }"
            class="max-w-2xl text-display-sm font-medium text-ink-bright text-balance"
          >
            Impact measured in <span class="editorial text-accent">shipped</span> systems.
          </h2>
        </div>
        <p
          v-reveal="{ y: 20, duration: 800, delay: 140 }"
          class="max-w-sm text-base leading-relaxed text-ink-dim"
        >
          A snapshot of four years of building, deploying and keeping production
          software alive.
        </p>
      </div>

      <dl class="mt-16 grid border-t border-line sm:grid-cols-2 lg:grid-cols-4">
        <div
          v-for="(a, i) in achievements"
          :key="a.label"
          v-reveal="{ y: 24, duration: 700, delay: i * 90 }"
          class="border-b border-line py-8 lg:py-10"
          :class="i > 0 ? 'lg:border-l lg:border-line lg:pl-8' : ''"
        >
          <dt class="font-display text-[clamp(3rem,7vw,5.5rem)] font-medium leading-none tracking-tightest text-ink-bright">
            <AnimatedCounter :value="a.value" :suffix="a.suffix" />
          </dt>
          <dd class="mt-4 label">{{ a.label }}</dd>
        </div>
      </dl>
    </div>
  </section>
</template>
