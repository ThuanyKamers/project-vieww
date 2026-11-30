import { useEffect, useRef, useState } from 'react'
import { journey } from '../data/journey'
import { createJourneyGlobe, type JourneyGlobeHandle } from '../lib/globe'
import { prefersReducedMotion } from '../lib/reducedMotion'

/**
 * Thin React wrapper: mounts the Three.js globe, starts it when it scrolls
 * into view, pauses it when it leaves the screen, and cleans up on unmount.
 */
export default function JourneyGlobe() {
  const containerRef = useRef<HTMLDivElement>(null)
  const globeRef = useRef<JourneyGlobeHandle | null>(null)
  const [reducedMotion] = useState(prefersReducedMotion)
  const [webglFailed, setWebglFailed] = useState(false)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let globe: JourneyGlobeHandle
    try {
      globe = createJourneyGlobe(container, journey, { reducedMotion })
    } catch {
      setWebglFailed(true)
      return
    }
    globeRef.current = globe

    const observer = new IntersectionObserver(
      ([entry]) => {
        globe.setVisible(entry.isIntersecting)
        if (entry.isIntersecting) globe.play()
      },
      { threshold: 0.35 },
    )
    observer.observe(container)

    return () => {
      observer.disconnect()
      globe.destroy()
      globeRef.current = null
    }
  }, [reducedMotion])

  if (webglFailed) {
    return (
      <p className="globe-fallback">
        The 3D globe needs WebGL, which this browser doesn't support. The route is listed on this page.
      </p>
    )
  }

  return (
    <div className="globe-wrap">
      <div ref={containerRef} className="globe-canvas" aria-hidden="true" />
      {!reducedMotion && (
        <button type="button" className="button-secondary globe-replay" onClick={() => globeRef.current?.replay()}>
          Replay journey
        </button>
      )}
    </div>
  )
}
