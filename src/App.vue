<script setup>
import { ref } from 'vue'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { useLenis } from '@/composables/useLenis'

import Preloader from '@/components/Preloader.vue'
import ScrollProgress from '@/components/ScrollProgress.vue'
import CursorGlow from '@/components/CursorGlow.vue'
import NavBar from '@/components/NavBar.vue'
import JourneyStage from '@/components/JourneyStage.vue'

import HeroSection from '@/sections/HeroSection.vue'
import AboutSection from '@/sections/AboutSection.vue'
import ExperienceSection from '@/sections/ExperienceSection.vue'
import ProjectsSection from '@/sections/ProjectsSection.vue'
import DataSection from '@/sections/DataSection.vue'
import ArchitectureSection from '@/sections/ArchitectureSection.vue'
import TechStackSection from '@/sections/TechStackSection.vue'
import AchievementsSection from '@/sections/AchievementsSection.vue'
import ContactSection from '@/sections/ContactSection.vue'
import FooterSection from '@/sections/FooterSection.vue'

const { reduced } = useReducedMotion()
const { scrollTo } = useLenis({ reduced })
const ready = ref(false)
</script>

<template>
  <Preloader @done="ready = true" />

  <a
    href="#about"
    class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[110] focus:bg-accent focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:uppercase focus:tracking-label focus:text-white"
    >Skip to content</a
  >

  <ScrollProgress />
  <CursorGlow />
  <NavBar :scroll-to="scrollTo" />

  <!-- The persistent 3D journey: one character, walked through the whole page. -->
  <JourneyStage />

  <main class="relative">
    <!-- Global backdrop: flat ground with a faint dotted grain. Sits below the
         journey layer (−10 vs −5), so it grounds the page for reduced-motion
         visitors without ever covering the 3D world. -->
    <div class="pointer-events-none fixed inset-0 -z-10 bg-ground">
      <div class="absolute inset-0 bg-dots opacity-30" />
    </div>

    <HeroSection :scroll-to="scrollTo" />
    <AboutSection />
    <ExperienceSection />
    <ProjectsSection />
    <DataSection />
    <ArchitectureSection />
    <TechStackSection />
    <AchievementsSection />
    <ContactSection />
    <FooterSection :scroll-to="scrollTo" />
  </main>
</template>
