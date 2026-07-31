<script setup>
import { ref } from 'vue'
import SceneCanvas from '@/components/SceneCanvas.vue'
import CharFlip from '@/components/CharFlip.vue'
import PlusMark from '@/components/PlusMark.vue'
import { createContactScene } from '@/three/ContactScene'
import { profile } from '@/data/content'

const copied = ref(false)
const copyEmail = async () => {
  try {
    await navigator.clipboard.writeText(profile.email)
    copied.value = true
    setTimeout(() => (copied.value = false), 1800)
  } catch {
    window.location.href = profile.socials.email
  }
}

const links = [
  { label: 'Email', value: profile.email, href: profile.socials.email },
  { label: 'LinkedIn', value: '/in/akash-sudhir-mhatre', href: profile.socials.linkedin },
  { label: 'GitHub', value: '@Akashmhatredev', href: profile.socials.github },
  { label: 'Based in', value: profile.location, href: null },
]
</script>

<template>
  <section id="contact" class="relative overflow-hidden border-t border-line py-28 md:py-40">
    <SceneCanvas
      :factory="createContactScene"
      label="Drifting particle constellations"
    />
    <div class="pointer-events-none absolute inset-0 bg-gradient-to-b from-ground/85 via-ground/25 to-ground/85" />

    <div class="container-wide relative z-10">
      <div class="flex items-center gap-4">
        <span v-reveal="{ y: 16, duration: 600 }" class="label-accent">[ 10 ]</span>
        <span v-reveal="{ y: 16, duration: 600, delay: 40 }" class="label">Contact</span>
        <span class="h-px flex-1 bg-line" />
        <PlusMark class="text-ink-faint" />
      </div>

      <h2
        v-reveal="{ y: 36, duration: 900, delay: 100 }"
        class="mt-12 max-w-5xl text-display font-medium text-ink-bright text-balance"
      >
        Let's build something <span class="editorial text-accent">worth</span> running.
      </h2>

      <div class="mt-14 grid gap-12 lg:grid-cols-[1fr_auto] lg:items-end">
        <p
          v-reveal="{ y: 24, duration: 800, delay: 220 }"
          class="max-w-xl text-base leading-relaxed text-ink-dim md:text-lg"
        >
          I'm open to senior full-stack, platform and data-engineering roles — and
          to interesting problems in general. Tell me what you're building.
        </p>

        <div v-reveal="{ y: 24, duration: 800, delay: 300 }" class="flex flex-wrap items-center gap-3">
          <a :href="profile.socials.email" class="btn btn-solid">
            <CharFlip text="Start a conversation" />
            <span aria-hidden="true">→</span>
          </a>
          <button class="btn" @click="copyEmail">
            <span>{{ copied ? 'Copied' : 'Copy email' }}</span>
            <span aria-hidden="true">{{ copied ? '✓' : '⧉' }}</span>
          </button>
        </div>
      </div>

      <!-- Contact index -->
      <div class="mt-20 grid border-l border-t border-line sm:grid-cols-2 lg:grid-cols-4">
        <component
          :is="l.href ? 'a' : 'div'"
          v-for="(l, i) in links"
          :key="l.label"
          :href="l.href || undefined"
          :target="l.href && l.href.startsWith('http') ? '_blank' : undefined"
          :rel="l.href ? 'noopener' : undefined"
          v-reveal="{ y: 20, duration: 600, delay: 340 + i * 70 }"
          class="group border-b border-r border-line p-6 transition-colors duration-500"
          :class="l.href ? 'hover:bg-surface' : ''"
        >
          <p class="label">{{ l.label }}</p>
          <p
            class="mt-4 break-all font-display text-lg font-medium text-ink-bright transition-colors duration-300"
            :class="l.href ? 'group-hover:text-accent' : ''"
          >
            {{ l.value }}
          </p>
          <span
            v-if="l.href"
            class="mt-4 inline-block text-ink-faint transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
            aria-hidden="true"
            >↗</span
          >
        </component>
      </div>
    </div>
  </section>
</template>
