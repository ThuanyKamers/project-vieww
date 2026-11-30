import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The site is served from https://thuanykamers.github.io/frontend-application/
// so every asset URL must start with this base path.
export default defineConfig({
  plugins: [react()],
  base: '/frontend-application/',
})
