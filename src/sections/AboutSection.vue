<script setup>
import { ref, computed } from 'vue'
import SceneCanvas from '@/components/SceneCanvas.vue'
import SectionHeading from '@/components/SectionHeading.vue'
import PlusMark from '@/components/PlusMark.vue'
import Marquee from '@/components/Marquee.vue'
import { createNeuralScene } from '@/three/NeuralScene'
import { pillars, techNodes, projects } from '@/data/content'

const hovered = ref(null)

const projectById = computed(() => Object.fromEntries(projects.map((p) => [p.id, p])))
const activeProjects = computed(() => {
  const node = techNodes.find((t) => t.name === hovered.value)
  return node ? node.related : []
})

const icons = {
  graph: 'M4 18V6m0 12h16M8 14l3-4 3 3 4-6',
  layers: 'M12 3 3 8l9 5 9-5-9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5',
  orbit: 'M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M4.9 4.9a10 10 0 1 0 14.2 14.2',
  compass: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm3.5-13.5-2 5-5 2 2-5 5-2Z',
}

const ethos = ['Clarity first', 'Craft always', 'Built to scale', 'Owned end to end']
</script>

<template>
  <section id="about" class="relative overflow-hidden border-t border-line">
    <!-- Statement: oversized editorial type, no chrome. -->
    <div class="container-wide relative z-10 py-24 md:py-32">
      <p v-reveal="{ y: 16, duration: 600 }" class="label mb-10">[ 01 ] — About</p>
      <p
        v-reveal="{ y: 32, duration: 900 }"
        class="max-w-5xl font-display text-[clamp(1.6rem,4vw,3.4rem)] font-medium leading-[1.1] tracking-tight text-ink-bright text-balance"
      >
        I take products from a blank schema to a system a business
        <span class="editorial text-accent">runs on</span> — enterprise SaaS,
        workflow automation, data platforms and the cloud they live on.
      </p>
      <p
        v-reveal="{ y: 24, duration: 800, delay: 160 }"
        class="mt-8 max-w-2xl text-base leading-relaxed text-ink-dim md:text-lg"
      >
        Frontend, APIs, databases, pipelines, CI/CD and on-call. I own every layer
        between the user and the metal, and I design each one to survive contact
        with production.
      </p>
    </div>

    <!-- Ethos marquee -->
    <div
      class="border-y border-line bg-surface/40 py-4 font-mono text-[10px] uppercase tracking-label text-ink-dim"
    >
      <Marquee :items="ethos" :duration="30" />
    </div>

    <!-- Narrative + interactive stack explorer -->
    <div class="relative">
      <div class="absolute inset-0 opacity-50">
        <SceneCanvas
          :factory="createNeuralScene"
          label="Animated network of technologies with pulsing connections"
        />
      </div>
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-b from-ground/90 via-ground/35 to-ground/90" />

      <div class="container-wide relative z-10 py-24 md:py-32">
        <SectionHeading index="02" eyebrow="Practice" title="How I work." />

        <div class="mt-14 grid gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <div
            v-reveal="{ y: 24, duration: 800 }"
            class="space-y-6 text-base leading-relaxed text-ink-dim md:text-lg"
          >
            <p>
              Over <span class="text-ink-bright">4+ years</span> I've shipped platforms
              real businesses run on — a route-planning and inventory SaaS with a
              configurable <span class="text-ink-bright">workflow engine</span>, a
              healthcare <span class="text-ink-bright">data lakehouse</span> on
              Databricks and Spark, a web3 creator marketplace, and high-volume
              marketing infrastructure.
            </p>
            <p>
              My instinct is to model the whole system first — data flow, failure
              modes, caching and queues, the deploy story — then build it with a
              product owner's obsession over the outcome. I'm equally at home in a
              Vue&nbsp;3 component, a Spark job, a PostgreSQL query plan, or an Nginx
              config on an AWS box.
            </p>
            <p class="text-ink-bright">
              Give me a hard, ambiguous problem and end-to-end ownership. That's where
              I do my best work.
            </p>
          </div>

          <div v-reveal="{ y: 24, duration: 800, delay: 120 }" class="panel p-6 md:p-8">
            <div class="flex items-start justify-between">
              <div>
                <p class="label-accent">Explore the stack</p>
                <p class="mt-2 text-sm text-ink-dim">
                  Hover a technology to see where I've shipped it.
                </p>
              </div>
              <PlusMark class="text-ink-faint" />
            </div>

            <div class="mt-6 flex flex-wrap gap-2">
              <button
                v-for="t in techNodes"
                :key="t.name"
                class="chip"
                :class="hovered === t.name ? 'border-accent bg-accent text-white' : ''"
                @mouseenter="hovered = t.name"
                @mouseleave="hovered = null"
                @focus="hovered = t.name"
                @blur="hovered = null"
              >
                {{ t.name }}
              </button>
            </div>

            <div class="mt-6 min-h-[96px] border-t border-line pt-5">
              <transition mode="out-in" name="fade">
                <div v-if="activeProjects.length" :key="hovered" class="space-y-3">
                  <p class="label">Shipped in</p>
                  <div class="flex flex-wrap gap-2">
                    <span
                      v-for="pid in activeProjects"
                      :key="pid"
                      class="inline-flex items-center gap-2 border border-line-strong px-3 py-1.5 text-sm text-ink-bright"
                    >
                      <span class="h-1 w-1 rounded-full bg-accent" />
                      {{ projectById[pid].name }}
                    </span>
                  </div>
                </div>
                <p v-else class="pt-2 text-sm text-ink-faint">
                  Nine technologies, four flagship platforms — all connected.
                </p>
              </transition>
            </div>
          </div>
        </div>

        <!-- Pillars — numbered, hairline-ruled cells -->
        <div class="mt-20 grid border-t border-line sm:grid-cols-2 lg:grid-cols-4">
          <article
            v-for="(p, i) in pillars"
            :key="p.title"
            v-reveal="{ y: 24, duration: 700, delay: i * 90 }"
            class="group relative border-b border-line p-7 transition-colors duration-500 hover:bg-surface md:p-8"
            :class="i > 0 ? 'lg:border-l lg:border-line' : ''"
          >
            <div class="flex items-start justify-between">
              <span class="label-accent">0{{ i + 1 }}</span>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.2"
                class="h-6 w-6 text-ink-faint transition-colors duration-500 group-hover:text-accent"
              >
                <path :d="icons[p.icon]" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </div>
            <h3 class="mt-10 text-xl font-medium text-ink-bright">{{ p.title }}</h3>
            <p class="mt-3 text-sm leading-relaxed text-ink-dim">{{ p.body }}</p>
          </article>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(6px);
}
</style>
