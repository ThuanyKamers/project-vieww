# Thuany Kamers · Frontend application page

A one-page site I built for my application as a **Frontend Developer (video & development)**.
It shows, mostly with visuals and very little text, how my work matches each point of the job ad.
It is designed to be shown on a shared screen during a video call.

**Live:** https://thuanykamers.github.io/project-vieww/

> **Note:** this repository is **temporarily public** so I can show the page in an interview.
> The page is not listed in search engines. After the presentation, I will remove the brand names
> mentioned here, as well as any images and videos that may not be used commercially.

## What's on the page

| Section | What it shows |
| --- | --- |
| Hero | A football pitch drawn to scale (105 × 68 m) in SVG, tilted in 3D with CSS, its lines drawn by GSAP |
| Football → planet | Scrolling turns a football into the planet (Three.js); then my journey Florianópolis → Setúbal → Florianópolis → Aachen → Cologne area plays by itself |
| One section per point of the job ad | Short title, big numbers that count up, and real screenshots of my projects and channels in 3D |
| From camera to browser | An animated diagram of a simplified live video and data pipeline (SRT, WebRTC, gRPC, REST) and a TCP vs UDP demo |
| How I work with AI | A plain statement about how I use AI tools |
| Contact | Email, LinkedIn, GitHub |

## Stack

- **React + TypeScript + Vite**
- **Three.js** for the football and the globe
- **GSAP** (ScrollTrigger, MotionPathPlugin) for scroll-driven and timeline animation
- **topojson-client + world-atlas** (Natural Earth data) for the land shapes on the globe
- **GitHub Actions → GitHub Pages** for CI/CD

## How the code is organised

```
src/
  data/        content only (journey stops, sections) – no logic
  lib/         framework-agnostic logic (the Three.js scene, timing math, reduced-motion check)
  components/  React components that render the data and mount the logic
  styles/      one global stylesheet with CSS variables for the theme
```

- **The 3D scene doesn't depend on React.** `lib/globe.ts` creates the scene and exposes `setMorph()` and `destroy()`. React only mounts it, so it could be reused in Svelte with a thin wrapper.
- **The football is drawn in a shader.** A classic ball is a truncated icosahedron: 12 pentagons centred on an icosahedron's corners and 20 hexagons on its faces. For each pixel, the shader finds the closest panel centre (a spherical Voronoi diagram). Pentagons get a 4.44° penalty so they come out smaller, like on a real ball.
- **Scroll drives the morph, a clock drives the journey.** The ball → planet morph is a pure function of scroll progress, so it reverses when you scroll up. Once the planet is complete, the journey plays on a `requestAnimationFrame` clock and stops by itself.
- **Timing math lives outside Three.js** (`lib/journeyTimeline.ts`), so the page can use it before the 3D code has loaded.

## UX and accessibility decisions

- **Built for a shared screen:** one idea per screen, big type, big numbers, real screenshots instead of paragraphs.
- **`prefers-reduced-motion` is respected everywhere:** the scroll scene becomes a static globe with the full route, numbers don't count, cards and screenshots don't animate, and moving packets are hidden.
- **Continuous animation can be paused** (the pipeline has a Pause button) and only runs while it's on screen.
- **Text alternatives:** the canvas is `aria-hidden`, and the route is also available as a list for screen readers; the SVG diagrams have a `<title>` and `<desc>`; screenshots have alt text.
- **Contrast:** light text on a near-black green background, well above WCAG AA.
- **Performance:** Three.js is code-split with `React.lazy` and only loads with the globe section; screenshots are WebP and lazy-loaded; animations stop when they're not visible.

## How I used AI

I built this page with AI coding tools (Claude), and I say so openly. I decided what the page should show, wrote the content and the honesty rules (only real facts, no invented experience), reviewed each section in the browser, asked for changes, and shipped every section through a pull request. I also keep what I put online secure: in my other projects, every pull request runs CodeQL security scans and database permission tests, and CI jobs only get the permissions they need.

## Run it locally

```bash
npm install
npm run dev      # development server
npm run build    # type-check + production build
```

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`: install with `npm ci`, type-check and build, then publish `dist/` to GitHub Pages. The workflow only gets the permissions it needs.

## Credits

- Land data: [Natural Earth](https://www.naturalearthdata.com/) via [world-atlas](https://github.com/topojson/world-atlas)
- Screenshots and screen recordings are of my own projects.
- Football clip in the TCP vs UDP example: a free stock video from [Pexels](https://www.pexels.com/).
- This is a personal page. It is not affiliated with or endorsed by any company.
