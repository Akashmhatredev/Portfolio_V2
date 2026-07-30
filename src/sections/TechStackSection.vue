<script setup>
import SectionHeading from '@/components/SectionHeading.vue'
import Marquee from '@/components/Marquee.vue'
import PlusMark from '@/components/PlusMark.vue'
import { techGroups } from '@/data/content'

// One flat list for the ticker under the grid.
const allTech = techGroups.flatMap((g) => g.items)
</script>

<template>
  <section id="stack" class="relative border-t border-line py-24 md:py-32">
    <div class="container-wide relative z-10">
      <SectionHeading index="07" eyebrow="Toolkit" title="What I reach for, end to end.">
        A full-stack toolkit spanning frontend, backend, data engineering and
        cloud — chosen for production, not for show.
      </SectionHeading>

      <!-- Hairline bento: cells share rules, no rounded chrome. -->
      <div class="mt-16 grid border-l border-t border-line sm:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="(g, i) in techGroups"
          :key="g.group"
          v-reveal="{ y: 20, duration: 700, delay: i * 70 }"
          class="group relative border-b border-r border-line p-7 transition-colors duration-500 hover:bg-surface md:p-8"
          :class="g.span"
        >
          <div class="flex items-baseline justify-between">
            <h3 class="font-display text-xl font-medium text-ink-bright">{{ g.group }}</h3>
            <span class="label-accent">{{ String(g.items.length).padStart(2, '0') }}</span>
          </div>

          <div class="mt-5 h-px w-full bg-line transition-colors duration-500 group-hover:bg-accent" />

          <div class="mt-6 flex flex-wrap gap-2">
            <span
              v-for="item in g.items"
              :key="item"
              class="border border-line px-3 py-1.5 text-sm text-ink-dim transition-colors duration-300 hover:border-ink-faint hover:text-ink-bright"
            >
              {{ item }}
            </span>
          </div>
        </article>

        <!-- Filler cell so the bento tiles cleanly on a 3-column grid. -->
        <div
          class="relative hidden items-center justify-center border-b border-r border-line p-8 lg:flex"
        >
          <div class="text-center">
            <PlusMark class="mx-auto text-accent" :size="16" />
            <p class="mt-5 max-w-[16rem] text-sm leading-relaxed text-ink-faint">
              New tools earn their place by surviving production — not by being new.
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- Full-bleed tech ticker -->
    <div
      class="mt-20 border-y border-line py-5 font-display text-xl font-medium text-ink-dim md:text-3xl"
    >
      <Marquee :items="allTech" :duration="60" separator="/" />
    </div>
  </section>
</template>
