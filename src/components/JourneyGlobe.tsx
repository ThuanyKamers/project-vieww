import { useEffect, useRef, useState, type RefObject } from 'react'
import { journey } from '../data/journey'
import { createJourneyGlobe, type JourneyGlobeHandle } from '../lib/globe'

interface Props {
  /** Filled with the globe so the section can drive it from scroll. */
  globeRef: RefObject<JourneyGlobeHandle | null>
  /** Morph progress (from scroll) at the moment the globe finishes loading. */
  morphRef: RefObject<number>
  reducedMotion: boolean
  onShownStopChange: (index: number) => void
}

/** Thin React wrapper: creates the Three.js scene and cleans it up on unmount. */
export default function JourneyGlobe({ globeRef, morphRef, reducedMotion, onShownStopChange }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [webglFailed, setWebglFailed] = useState(false)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let globe: JourneyGlobeHandle
    try {
      globe = createJourneyGlobe(container, journey, { reducedMotion, onShownStopChange })
    } catch {
      setWebglFailed(true)
      return
    }
    globe.setMorph(morphRef.current)
    globeRef.current = globe

    return () => {
      globe.destroy()
      globeRef.current = null
    }
  }, [globeRef, morphRef, reducedMotion, onShownStopChange])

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
    </div>
  )
}
