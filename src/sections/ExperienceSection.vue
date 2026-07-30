<script setup>
import { ref } from 'vue'
import SectionHeading from '@/components/SectionHeading.vue'
import PlusMark from '@/components/PlusMark.vue'
import { experience } from '@/data/content'

// Accordion-style index: the first role is open by default.
const open = ref(0)
const toggle = (i) => (open.value = open.value === i ? -1 : i)
</script>

<template>
  <section id="experience" class="relative border-t border-line py-24 md:py-32">
    <div class="container-wide relative z-10">
      <SectionHeading index="03" eyebrow="Experience" title="Where I've built and shipped.">
        From full-stack foundations to architecting enterprise SaaS and data
        platforms — the systems, and what they had to survive.
      </SectionHeading>

      <ol class="mt-16 border-t border-line">
        <li
          v-for="(job, i) in experience"
          :key="job.company + job.period"
          v-reveal="{ y: 20, duration: 700, delay: i * 90 }"
          class="border-b border-line"
        >
          <button
            class="group flex w-full items-center gap-6 py-7 text-left transition-colors duration-500 hover:text-ink-bright md:py-9"
            :aria-expanded="open === i"
            @click="toggle(i)"
          >
            <span class="label w-14 shrink-0 md:w-20">0{{ i + 1 }}</span>

            <span class="min-w-0 flex-1">
              <span
                class="block font-display text-2xl font-medium tracking-tight transition-colors duration-500 md:text-4xl"
                :class="open === i ? 'text-accent' : 'text-ink-bright'"
                >{{ job.role }}</span
              >
              <span class="mt-2 block text-sm text-ink-dim">
                {{ job.company }} — {{ job.focus }}
              </span>
            </span>

            <span class="label hidden shrink-0 sm:block">{{ job.period }}</span>

            <PlusMark
              class="shrink-0 text-ink-faint transition-transform duration-500 ease-studio"
              :class="open === i ? 'rotate-45 text-accent' : 'group-hover:rotate-90'"
              :size="15"
            />
          </button>

          <!-- Detail panel -->
          <div
            class="grid overflow-hidden transition-[grid-template-rows,opacity] duration-500 ease-studio"
            :class="open === i ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'"
          >
            <div class="min-h-0">
              <div class="grid gap-8 pb-10 md:grid-cols-[5rem_1fr] md:gap-6">
                <span class="label sm:hidden">{{ job.period }}</span>
                <span class="hidden md:block" />
                <div>
                  <ul class="space-y-4 border-l border-line pl-6">
                    <li
                      v-for="(point, pi) in job.points"
                      :key="pi"
                      class="relative text-sm leading-relaxed text-ink-dim md:text-base"
                    >
                      <span class="absolute -left-[25px] top-2.5 h-px w-3 bg-line-strong" />
                      {{ point }}
                    </li>
                  </ul>
                  <div class="mt-6 flex flex-wrap gap-2 pl-6">
                    <span v-for="t in job.tags" :key="t" class="chip">{{ t }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </li>
      </ol>
    </div>
  </section>
</template>
