import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

// https://vite.dev/config
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        // Split the heavy WebGL/animation vendors so first paint stays light.
        manualChunks: {
          three: ['three'],
          gsap: ['gsap'],
          motion: ['lenis'],
        },
      },
    },
  },
})
