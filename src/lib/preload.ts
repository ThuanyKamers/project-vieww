/*
 * The two heaviest sections live in their own chunks. Keeping the import()
 * calls here means React.lazy and the idle-time preload share the same
 * request: whichever runs first downloads the chunk, the other reuses it.
 */
export const loadJourneyGlobe = () => import('../components/JourneyGlobe')
export const loadVideoPipeline = () => import('../components/VideoPipeline')

/** Warm both chunks once the browser is idle, so they're ready before the user scrolls to them. */
export function preloadHeavySections(): () => void {
  const run = () => {
    void loadJourneyGlobe()
    void loadVideoPipeline()
  }
  if ('requestIdleCallback' in window) {
    const id = window.requestIdleCallback(run, { timeout: 3000 })
    return () => window.cancelIdleCallback(id)
  }
  const timer = setTimeout(run, 1500)
  return () => clearTimeout(timer)
}
