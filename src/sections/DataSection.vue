<script setup>
import SceneCanvas from '@/components/SceneCanvas.vue'
import SectionHeading from '@/components/SectionHeading.vue'
import PlusFrame from '@/components/PlusFrame.vue'
import { createLakehouseScene } from '@/three/LakehouseScene'

const layers = [
  {
    name: 'Bronze',
    tag: 'Raw · Immutable',
    color: '#C2703D',
    desc: 'Raw source data landed as-is — every record, fully auditable. The single ingestion point for the lakehouse.',
    points: ['Multi-source ingestion', 'Schema-on-read', 'Full history retained'],
  },
  {
    name: 'Silver',
    tag: 'Cleansed · Conformed',
    color: '#AEB9CC',
    desc: 'Cleaned, de-duplicated and conformed via Master Data Management. Entities resolved into a trusted model.',
    points: ['Data quality rules', 'MDM & entity resolution', 'Incremental processing'],
  },
  {
    name: 'Gold',
    tag: 'Curated · Insight',
    color: '#FFCF6B',
    desc: 'Business-ready, semantic models powering reporting and analytics. Organised insight, ready to serve.',
    points: ['Aggregated marts', 'Reporting layer', 'Analytics-ready'],
  },
]
</script>

<template>
  <section id="data" class="relative overflow-hidden border-t border-line py-24 md:py-32">
    <div class="pointer-events-none absolute inset-0 bg-dots opacity-40" />

    <div class="container-wide relative z-10">
      <SectionHeading index="05" eyebrow="Data engineering" title="From raw signal to trusted insight.">
        A governed lakehouse on Databricks and Spark — the medallion architecture
        behind BlueMatter. Raw records rain into Bronze, get conformed through
        Silver, and settle into business-ready models in Gold.
      </SectionHeading>

      <div class="mt-16 grid gap-8 lg:grid-cols-[1fr_1.05fr]">
        <!-- Live pipeline visual -->
        <PlusFrame v-reveal="{ y: 0, scale: 0.97, duration: 800 }" class="h-full">
          <div class="relative min-h-[420px] overflow-hidden border border-line bg-surface lg:min-h-[580px]">
            <SceneCanvas
              :factory="createLakehouseScene"
              label="Data lakehouse animation: particles flowing from Bronze to Silver to Gold layers"
            />
            <div class="pointer-events-none absolute inset-x-0 top-0 flex justify-between border-b border-line/70 p-4">
              <span class="label">medallion.pipeline</span>
              <span class="label-accent flex items-center gap-2">
                <span class="h-1.5 w-1.5 animate-blink rounded-full bg-accent" />live ETL
              </span>
            </div>
            <div class="pointer-events-none absolute inset-y-0 left-4 flex flex-col justify-around py-16 font-mono text-[10px] uppercase tracking-label">
              <span style="color: #c2703d">— Bronze</span>
              <span style="color: #aeb9cc">— Silver</span>
              <span style="color: #ffcf6b">— Gold</span>
            </div>
          </div>
        </PlusFrame>

        <!-- Layer breakdown -->
        <div class="border-t border-line">
          <div
            v-for="(l, i) in layers"
            :key="l.name"
            v-reveal="{ y: 0, x: 24, duration: 700, delay: i * 110 }"
            class="group border-b border-line py-7 transition-colors duration-500 hover:bg-surface"
          >
            <div class="flex items-start gap-5 px-1">
              <span
                class="mt-1 flex h-10 w-10 shrink-0 items-center justify-center border font-mono text-sm"
                :style="{ borderColor: l.color + '66', color: l.color }"
              >
                {{ l.name[0] }}
              </span>
              <div class="min-w-0">
                <div class="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <h3 class="font-display text-xl font-medium text-ink-bright">{{ l.name }} layer</h3>
                  <span
                    class="font-mono text-[10px] uppercase tracking-label"
                    :style="{ color: l.color }"
                    >{{ l.tag }}</span
                  >
                </div>
                <p class="mt-2.5 text-sm leading-relaxed text-ink-dim">{{ l.desc }}</p>
                <div class="mt-4 flex flex-wrap gap-2">
                  <span v-for="pt in l.points" :key="pt" class="chip">{{ pt }}</span>
                </div>
              </div>
              <span class="label ml-auto hidden shrink-0 sm:block">0{{ i + 1 }}</span>
            </div>
          </div>

          <div v-reveal="{ y: 20, duration: 700, delay: 300 }" class="flex flex-wrap gap-2 pt-7">
            <span class="chip">Databricks</span>
            <span class="chip">Apache Spark</span>
            <span class="chip">Spark SQL</span>
            <span class="chip">Delta Lake</span>
            <span class="chip">MDM</span>
            <span class="chip">ETL Pipelines</span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
