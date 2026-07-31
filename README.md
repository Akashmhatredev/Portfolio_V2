# Akash Mhatre — Portfolio

An award-caliber, highly interactive portfolio for **Akash Sudhir Mhatre**, Full Stack Engineer (Pune, India), positioning him as a senior engineer who architects and ships production-grade **enterprise SaaS, workflow automation, data platforms and cloud-native systems**.

Built to feel like a product-company landing page — glassmorphism, generous space, large type, bento grids, and five bespoke **Three.js** experiences — while staying fast, accessible and responsive.

---

## ✨ Highlights

- **Premium dark design system** — `#050816` base, `#38BDF8` / `#8B5CF6` accents, Inter + JetBrains Mono, frosted glass, soft glows, gradients.
- **Five custom WebGL scenes** (raw Three.js):
  1. **Hero — Workflow Engine**: Request → Manager → Finance / Operations → Completed nodes with glowing paths, traveling particles and cursor parallax.
  2. **About — Technology Neural Network**: a breathing mesh of tech nodes with data pulses.
  3. **Data — Lakehouse (Medallion)**: raw particles rain into **Bronze**, are cleansed through **Silver**, and snap into organised insight in **Gold**.
  4. **Projects — Galaxy**: featured projects orbit a glowing core over a deep starfield.
  5. **Contact — Constellations**: drifting particles form live constellation lines over twinkling stars.
- **Interactive Architecture explorer** — a draggable CSS-3D layer stack (Frontend → Cloud) with an inspectable legend.
- **Nine sections**: Hero, About, Experience timeline, Featured Projects (with case-study modals), Data Engineering, Architecture, Tech Stack (bento), Achievements (animated counters), GitHub Activity, Contact.
- **Motion**: Lenis smooth scroll driven by the GSAP ticker, a bespoke `v-reveal` scroll-reveal directive, animated counters, magnetic buttons, custom cursor glow.
- **Performance-first WebGL rig**: single shared lifecycle (`useThreeScene`) with DPR capped at 2, `IntersectionObserver` pausing off-screen scenes, tab-visibility pausing, and full GPU teardown on unmount.
- **Accessible & robust**: full `prefers-reduced-motion` support (scenes render a single static frame; reveals show instantly), keyboard-focusable controls, skip link, semantic landmarks, `aria-label`s on canvases. Content can never get stuck hidden.
- **SEO ready**: meta/Open Graph/Twitter tags, JSON-LD `Person`, `sitemap.xml`, `robots.txt`, generated OG image.

---

## 🧱 Tech Stack

| Area | Choice |
|------|--------|
| Framework | Vue 3 (`<script setup>`) |
| Build | Vite 5 |
| Styling | Tailwind CSS 3 (custom theme) |
| 3D | Three.js |
| Animation | GSAP + ScrollTrigger, Lenis, custom `v-reveal` directive |
| Fonts | Self-hosted `@fontsource-variable` Inter + JetBrains Mono |
| Deploy | Vercel |

---

## 🚀 Getting Started

Requires **Node 18+** (developed on Node 24).

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build → dist/
npm run preview    # preview the production build
```

### Deploy to Vercel

```bash
npm i -g vercel
vercel            # framework: Vite · build: npm run build · output: dist
```

`vercel.json` is included with clean URLs, long-lived asset caching and sensible security headers. No environment variables are required.

---

## 📁 Structure

```
src/
├─ main.js                 # app bootstrap + v-reveal directive
├─ App.vue                 # layout, Lenis, sections
├─ style.css               # Tailwind layers + design-system utilities
├─ data/content.js         # SINGLE source of truth for all copy/data
├─ directives/reveal.js    # dependable scroll-reveal directive
├─ composables/
│  ├─ useThreeScene.js      # shared Three.js lifecycle (RAF, resize, IO, teardown)
│  ├─ useLenis.js           # smooth scroll wired to the GSAP ticker
│  ├─ useJourneyProgress.js # scroll → journey station coordinate
│  └─ useReducedMotion.js
├─ three/                   # scene modules (Workflow, Neural, Lakehouse, Galaxy, Contact)
│  ├─ JourneyScene.js       # the persistent scroll-driven world (orchestrator)
│  └─ journey/
│     ├─ kit.js             # palette + cached geometry/material/texture toolkit
│     ├─ character.js       # the jointed developer rig + attachment sockets
│     ├─ poses.js           # animation clips (stateless samplers)
│     ├─ props.js           # the 23 collectible props + attachment lifecycle
│     ├─ environments.js    # the 9 section environments
│     ├─ stages.js          # the score: stations, actions, camera framing
│     └─ gltfCharacter.js   # optional rigged-model path (opt-in, see below)
├─ components/              # NavBar, SceneCanvas, JourneyStage, AnimatedCounter, …
└─ sections/                # one component per page section
```

**To edit content**, change `src/data/content.js` — projects, experience, stats, tech groups, links and nav all read from there.

---

## 🚶 The scroll-driven journey

A single 3D developer character walks the entire page. It lives on one persistent
fixed canvas behind the copy (`JourneyStage.vue`, z-index −5, never interactive), so
every existing interaction — nav, accordions, the case-study overlay, the hero's
hold-to-blast field — behaves exactly as before.

**How it works.** Scroll maps to a continuous *station coordinate* `stageT` (0 → 8),
one station per section. Everything else is derived from it: path position, gait,
camera framing, prop attachment, which environment is built. Nothing is keyframed on
a timeline, so the whole experience is a pure function of scroll and reverses exactly
when the visitor scrolls back up. Motion feel comes from a chain of damping —
`stageT` chases the scroll, the character chases `stageT`, the camera chases the
character — which is what makes the world feel connected to the page rather than
glued to it.

The mapping is anchored to the **real section elements**, not to a fraction of page
height, so copy edits or a different breakpoint can't drift the 3D beats away from
the content they belong to.

**Props.** Each section hands over one or more props (23 in total) that fly
magnetically into a named socket on the rig and stay equipped for the rest of the
journey — by the contact section the silhouette is carrying the whole career, and it
visibly leans under the load. Attachment happens in *socket-local* space, so a prop
can never visually detach from a moving character.

**Environments** are built lazily as the character approaches and transition via fog
into the same near-black the page background uses — so there is no seam to cross-fade.

### Tuning it

`src/three/journey/stages.js` is the score. One entry per station declares its
environment, its blended animation clips, and its camera framing (`off`, `fov`,
`screenX`/`screenY` — where the figure sits in frame). Re-blocking the whole
experience is a single-file edit.

### The character

The rig is **authored procedurally in Three.js** rather than loaded from a file. That
buys exact socket placement against real anatomy, animation that is a pure function
of scroll (so it reverses perfectly), and zero bytes of asset transfer that could
fail to load.

If you later author or license a rigged, animated model, drop it in `public/models/`
and set the env var — it will drive an `AnimationMixer`, take over the visuals, and
re-parent the sockets onto its bones, falling back to the procedural rig on any
failure:

```bash
VITE_JOURNEY_CHARACTER_URL=/models/developer.glb
```

Nothing in that path runs — not even a network request — unless the variable is set,
and the `GLTFLoader` ships as its own lazy chunk.

### Accessibility

Under `prefers-reduced-motion: reduce` the journey opts out **entirely** — a frozen
character while the reader scrolls past would read as broken rather than as reduced.
The page keeps its existing flat presentation with all content intact. The canvas and
the corner readout are `aria-hidden`; the sections remain the accessible source of
truth.

---

## 📝 Notes & Placeholders

These are intentionally illustrative — swap them for the real thing:

- **Résumé** — `public/Akash-Mhatre-Resume.pdf` is a generated placeholder (`node scripts/make-resume.mjs`). Replace it with your real PDF (same filename) — the Hero/nav download buttons already point to it.
- **GitHub activity** — the contribution heatmap and recent-activity feed in the GitHub section are rendered from a deterministic seeded generator so the graphic is stable. Wire `weeks`/`activity` in `src/sections/GithubSection.vue` to the GitHub GraphQL contributions API to go live.
- **Social links / email** — set in `src/data/content.js` (`profile.socials`). Update the LinkedIn/GitHub URLs to the exact handles.
- **Domain** — `index.html`, `sitemap.xml` and `robots.txt` reference `https://akashmhatre.dev/`; change to your deployed domain.

### Design decision: raw Three.js over TresJS

The brief suggested TresJS. This build uses **raw Three.js wrapped in a single Vue lifecycle composable** (`useThreeScene`) instead. For custom particle systems, additive-blended energy paths and per-frame buffer updates, direct Three.js gives finer control over performance (DPR capping, off-screen pausing, precise disposal) with no abstraction overhead. Each scene is a small, testable factory implementing `init / update / resize / dispose`, so swapping in TresJS later would be localized to `SceneCanvas.vue` + the scene modules.

---

## ⚡ Performance

- Vendors are code-split (`three`, `gsap`, `lenis`) so first paint stays light; Three.js loads as its own parallel chunk.
- Only visible scenes run their render loop; hidden tabs and off-screen canvases are paused.
- Device pixel ratio is capped at 2 to protect fill-rate on high-DPI displays; the
  full-viewport journey canvas trims further (1.75 desktop / 1.5 mobile), where the
  difference is invisible at that scale.
- The journey holds a fixed GPU budget: geometry, materials and label textures are
  cached and shared world-wide, repeated elements (floor ticks, cube swarms, star
  fields, corridor pillars) are instanced, and only four environments are resident at
  once. Measured **103–437 draw calls** and ≤36k triangles across the whole page, with
  10 shader programs total.
- All fonts are self-hosted and subset by `@fontsource` for fast, layout-shift-free loading.

Built and verified headless (Chrome) with **zero console errors/warnings** across desktop and mobile viewports.
