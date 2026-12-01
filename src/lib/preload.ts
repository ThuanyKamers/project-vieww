/*
 * The heaviest section (Three.js) lives in its own chunk. Keeping the import()
 * call here means React.lazy and the idle-time preload share the same
 * request: whichever runs first downloads the chunk, the other reuses it.
 */
export const loadVideoPipeline = () => import('../components/VideoPipeline')

/** Warm the chunk once the browser is idle, so they're ready before the user scrolls to them. */
export function preloadHeavySections(): () => void {
  const run = () => {
    void loadVideoPipeline()
  }
  if ('requestIdleCallback' in window) {
    const id = window.requestIdleCallback(run, { timeout: 3000 })
    return () => window.cancelIdleCallback(id)
  }
  const timer = setTimeout(run, 1500)
  return () => clearTimeout(timer)
}
