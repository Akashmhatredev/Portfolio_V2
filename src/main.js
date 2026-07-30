import { createApp } from 'vue'
import '@fontsource-variable/manrope'
import '@fontsource-variable/martian-mono'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import './style.css'
import RevealPlugin from './directives/reveal'
import App from './App.vue'

createApp(App).use(RevealPlugin).mount('#app')
