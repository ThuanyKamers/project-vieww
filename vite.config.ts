import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The site is served from https://thuanykamers.github.io/project-vieww/
// so every asset URL must start with this base path.
export default defineConfig({
  plugins: [react()],
  base: '/project-vieww/',
  build: {
    // The only chunk above Vite's 500 kB default is the lazy-loaded globe
    // (Three.js, ~160 kB gzipped). It loads after the first paint, so the
    // limit is raised on purpose instead of hiding a real problem.
    chunkSizeWarningLimit: 700,
  },
})
