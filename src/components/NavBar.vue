<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { navLinks, profile } from '@/data/content'
import CharFlip from '@/components/CharFlip.vue'
import PlusMark from '@/components/PlusMark.vue'

const props = defineProps({
  scrollTo: { type: Function, required: true },
})

const scrolled = ref(false)
const hidden = ref(false) // hide on scroll-down, reveal on scroll-up
const active = ref('')
const menuOpen = ref(false)
let observer
let lastY = 0

const onScroll = () => {
  const y = window.scrollY
  scrolled.value = y > 40
  hidden.value = y > 240 && y > lastY && !menuOpen.value
  lastY = y
}

const go = (id) => {
  menuOpen.value = false
  props.scrollTo('#' + id)
}

watch(menuOpen, (open) => {
  document.body.style.overflow = open ? 'hidden' : ''
})

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()

  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) active.value = e.target.id
      })
    },
    { rootMargin: '-45% 0px -50% 0px' }
  )
  navLinks.forEach((l) => {
    const el = document.getElementById(l.id)
    if (el) observer.observe(el)
  })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  observer?.disconnect()
  document.body.style.overflow = ''
})
</script>

<template>
  <header
    class="fixed inset-x-0 top-0 z-50 transition-transform duration-500 ease-studio"
    :class="hidden ? '-translate-y-full' : 'translate-y-0'"
  >
    <div
      class="transition-colors duration-500"
      :class="scrolled && !menuOpen ? 'border-b border-line bg-ground/85 backdrop-blur-md' : 'border-b border-transparent'"
    >
      <div class="container-wide flex items-center justify-between py-4 md:py-5">
        <!-- Wordmark -->
        <button
          class="group flex items-center gap-2.5 text-left"
          @click="scrollTo(0)"
          aria-label="Back to top"
        >
          <span
            class="flex h-8 w-8 items-center justify-center border border-line bg-surface font-display text-sm font-medium text-ink-bright transition-colors duration-500 group-hover:border-accent group-hover:text-accent"
            >A</span
          >
          <span class="hidden leading-none sm:block">
            <span class="block font-display text-sm font-medium tracking-tight text-ink-bright">
              {{ profile.shortName }}<span class="text-accent">.</span>
            </span>
            <span class="mt-1 block font-mono text-[9px] uppercase tracking-label text-ink-faint">
              {{ profile.role }}
            </span>
          </span>
        </button>

        <!-- Desktop links -->
        <ul class="hidden items-center gap-x-7 lg:flex">
          <li v-for="l in navLinks" :key="l.id">
            <button
              class="block font-mono text-[10px] font-light uppercase tracking-label transition-colors duration-300"
              :class="active === l.id ? 'text-accent' : 'text-ink-soft hover:text-ink-bright'"
              @click="go(l.id)"
            >
              <CharFlip :text="l.label" />
            </button>
          </li>
        </ul>

        <div class="flex items-center gap-3">
          <a
            :href="profile.socials.email"
            class="hidden items-center gap-2 border border-line-strong px-4 py-2.5 font-mono text-[10px] uppercase tracking-label text-ink-bright transition-colors duration-500 hover:border-accent hover:bg-accent hover:text-white md:inline-flex"
          >
            <span class="h-1.5 w-1.5 rounded-full bg-accent" />
            <CharFlip text="Let's talk" />
          </a>

          <!-- Menu toggle -->
          <button
            class="flex items-center gap-2 border border-line px-3 py-2.5 font-mono text-[10px] uppercase tracking-label text-ink-bright transition-colors duration-300 hover:border-line-strong lg:hidden"
            :aria-expanded="menuOpen"
            aria-label="Toggle menu"
            @click="menuOpen = !menuOpen"
          >
            <span class="flex flex-col gap-[3px]">
              <span
                class="block h-px w-3.5 bg-current transition-transform duration-300"
                :class="menuOpen ? 'translate-y-[2px] rotate-45' : ''"
              />
              <span
                class="block h-px w-3.5 bg-current transition-transform duration-300"
                :class="menuOpen ? '-translate-y-[2px] -rotate-45' : ''"
              />
            </span>
            {{ menuOpen ? 'Close' : 'Menu' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Full-screen mobile menu -->
    <transition
      enter-active-class="transition-[clip-path,opacity] duration-500 ease-wipe"
      enter-from-class="opacity-0 [clip-path:inset(0_0_100%_0)]"
      leave-active-class="transition-[clip-path,opacity] duration-400 ease-wipe"
      leave-to-class="opacity-0 [clip-path:inset(0_0_100%_0)]"
    >
      <div
        v-if="menuOpen"
        class="fixed inset-0 top-0 -z-10 flex h-dvh flex-col justify-between overflow-y-auto bg-ground px-gutter pb-10 pt-28 lg:hidden"
      >
        <nav>
          <button
            v-for="(l, i) in navLinks"
            :key="l.id"
            class="group flex w-full items-baseline justify-between border-b border-line py-4 text-left"
            @click="go(l.id)"
          >
            <span class="flex items-baseline gap-4">
              <span class="font-mono text-[10px] text-ink-faint"
                >0{{ i + 1 }}</span
              >
              <span
                class="font-display text-3xl font-medium tracking-tight transition-colors duration-300"
                :class="active === l.id ? 'text-accent' : 'text-ink-bright'"
                >{{ l.label }}</span
              >
            </span>
            <PlusMark
              class="text-ink-faint transition-transform duration-500 group-hover:rotate-90"
            />
          </button>
        </nav>

        <div class="mt-10 space-y-2">
          <p class="label">Get in touch</p>
          <a
            :href="profile.socials.email"
            class="block font-display text-xl text-ink-bright underline-offset-4 hover:text-accent hover:underline"
            >{{ profile.email }}</a
          >
          <p class="label pt-2">{{ profile.location }}</p>
        </div>
      </div>
    </transition>
  </header>
</template>
