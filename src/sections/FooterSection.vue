<script setup>
import CharFlip from '@/components/CharFlip.vue'
import PlusMark from '@/components/PlusMark.vue'
import { profile, navLinks } from '@/data/content'

defineProps({ scrollTo: { type: Function, required: true } })

const year = 2026
const socials = [
  { label: 'GitHub', href: profile.socials.github },
  { label: 'LinkedIn', href: profile.socials.linkedin },
  { label: 'Email', href: profile.socials.email },
]
</script>

<template>
  <footer class="relative overflow-hidden border-t border-line">
    <div class="container-wide py-16 md:py-20">
      <!-- Top row: availability + back to top -->
      <div class="flex flex-wrap items-start justify-between gap-8 border-b border-line pb-12">
        <div class="max-w-md">
          <p class="label mb-5 flex items-center gap-2">
            <span class="h-1.5 w-1.5 animate-blink rounded-full bg-accent" />
            Open to work
          </p>
          <p class="font-display text-2xl font-medium leading-snug text-ink-bright md:text-3xl">
            Have a system that needs building?
            <a
              :href="profile.socials.email"
              class="editorial text-accent underline decoration-1 underline-offset-[6px]"
              >Write to me.</a
            >
          </p>
        </div>

        <button
          class="group flex items-center gap-3 border border-line px-5 py-3 font-mono text-[10px] uppercase tracking-label text-ink-dim transition-colors duration-500 hover:border-accent hover:text-accent"
          @click="scrollTo(0)"
        >
          <CharFlip text="Back to top" />
          <span class="transition-transform duration-500 group-hover:-translate-y-1" aria-hidden="true">↑</span>
        </button>
      </div>

      <!-- Index columns -->
      <div class="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p class="label mb-5">Index</p>
          <ul class="space-y-2.5">
            <li v-for="l in navLinks.slice(0, 4)" :key="l.id">
              <button
                class="text-sm text-ink-dim transition-colors duration-300 hover:text-ink-bright"
                @click="scrollTo('#' + l.id)"
              >
                <CharFlip :text="l.label" />
              </button>
            </li>
          </ul>
        </div>

        <div>
          <p class="label mb-5">&nbsp;</p>
          <ul class="space-y-2.5">
            <li v-for="l in navLinks.slice(4)" :key="l.id">
              <button
                class="text-sm text-ink-dim transition-colors duration-300 hover:text-ink-bright"
                @click="scrollTo('#' + l.id)"
              >
                <CharFlip :text="l.label" />
              </button>
            </li>
          </ul>
        </div>

        <div>
          <p class="label mb-5">Elsewhere</p>
          <ul class="space-y-2.5">
            <li v-for="s in socials" :key="s.label">
              <a
                :href="s.href"
                :target="s.href.startsWith('http') ? '_blank' : undefined"
                rel="noopener"
                class="text-sm text-ink-dim transition-colors duration-300 hover:text-ink-bright"
              >
                <CharFlip :text="s.label" />
              </a>
            </li>
          </ul>
        </div>

        <div>
          <p class="label mb-5">Contact</p>
          <a
            :href="profile.socials.email"
            class="block break-all text-sm text-ink-dim transition-colors duration-300 hover:text-accent"
            >{{ profile.email }}</a
          >
          <p class="mt-2.5 text-sm text-ink-faint">{{ profile.location }}</p>
          <a
            :href="profile.resume"
            download
            class="mt-4 inline-flex items-center gap-2 text-sm text-ink-dim transition-colors duration-300 hover:text-accent"
          >
            Résumé <span aria-hidden="true">↓</span>
          </a>
        </div>
      </div>
    </div>

    <!-- Oversized wordmark, cropped by the viewport edge -->
    <div class="relative border-t border-line">
      <button
        class="group block w-full px-gutter pb-2 pt-8 text-left"
        @click="scrollTo(0)"
        aria-label="Back to top"
      >
        <span
          class="block font-display text-mega font-medium leading-[0.8] tracking-tightest text-ink-bright/90 transition-colors duration-700 group-hover:text-ink-bright"
        >
          Akash Mhatre<span class="text-accent">.</span>
        </span>
      </button>
    </div>

    <!-- Colophon -->
    <div class="border-t border-line">
      <div
        class="container-wide flex flex-col items-start justify-between gap-3 py-5 md:flex-row md:items-center"
      >
        <p class="label">© {{ year }} {{ profile.name }} — All rights reserved</p>
        <div class="flex items-center gap-3">
          <PlusMark class="text-ink-faint" :size="9" />
          <p class="label">Built with Vue 3 · Three.js · GSAP</p>
        </div>
      </div>
    </div>
  </footer>
</template>
