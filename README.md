# Leon Truzqy Zainun — Portfolio

A dark, editorial single-page portfolio for an AI engineer & full-stack developer.
GPU particle wave-field hero, smooth scroll, split-text reveals, magnetic CTAs —
fully self-contained with zero CDN dependencies.

## Stack

- **Three.js** — custom-shader particle terrain + floating data sparks (hero)
- **GSAP + ScrollTrigger** — preloader, char/word reveals, scroll storytelling
- **Lenis** — smooth scrolling
- Vanilla HTML/CSS/JS, no build step. All libraries and fonts are vendored
  under `assets/vendor` and `assets/fonts`.

## Run locally

Any static server works (ES modules need `http://`, not `file://`):

```bash
npm run dev          # python http.server on :4173
# or
npx serve .
```

Then open http://localhost:4173.

## Deploy

Static output — drop it on GitHub Pages, Netlify, Vercel, or any bucket.
All asset paths are relative, so it works from a subpath out of the box.

## Performance & accessibility

- Shader-side animation (vertex displacement) — the CPU stays idle
- Render loop pauses when the hero is off-screen or the tab is hidden
- DPR capped at 2; reduced particle counts on mobile
- `prefers-reduced-motion`: static scene, no preloader, instant content
- Semantic HTML, skip link, keyboard-focusable experience rows, JSON-LD
