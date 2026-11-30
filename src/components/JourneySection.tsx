import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { journey } from '../data/journey'
import type { JourneyGlobeHandle } from '../lib/globe'
import { clamp01 } from '../lib/journeyTimeline'
import { prefersReducedMotion } from '../lib/reducedMotion'
import { loadJourneyGlobe } from '../lib/preload'

gsap.registerPlugin(ScrollTrigger)

// Three.js is large, so the globe is split into its own chunk and loaded
// only when this section renders. The rest of the page stays fast.
const JourneyGlobe = lazy(loadJourneyGlobe)

/**
 * A tall section with a sticky stage. While it scrolls past, GSAP turns the
 * scroll position into a 0 → 1 value that morphs the football into the
 * planet. Once the planet is complete, the journey plays by itself.
 */
export default function JourneySection() {
  const [reducedMotion] = useState(prefersReducedMotion)
  const scrollRef = useRef<HTMLDivElement>(null)
  const globeRef = useRef<JourneyGlobeHandle | null>(null)
  const morphRef = useRef(reducedMotion ? 1 : 0)
  const [shownStop, setShownStop] = useState(reducedMotion ? journey.length - 1 : -1)

  useLayoutEffect(() => {
    const scroller = scrollRef.current
    if (reducedMotion || !scroller) return

    const state = { progress: 0 }
    const tween = gsap.to(state, {
      progress: 1,
      ease: 'none',
      // scrub: the tween follows the scrollbar (with 0.6 s of smoothing).
      scrollTrigger: { trigger: scroller, start: 'top top', end: 'bottom bottom', scrub: 0.6 },
      onUpdate: () => {
        // The first 60% of the scroll morphs ball → planet; the rest keeps the
        // stage on screen while the journey plays by itself.
        morphRef.current = clamp01(state.progress / 0.6)
        globeRef.current?.setMorph(morphRef.current)
      },
    })
    return () => {
      tween.scrollTrigger?.kill()
      tween.kill()
    }
  }, [reducedMotion])

  const stop = shownStop >= 0 ? journey[shownStop] : null

  return (
    <section className={`journey${reducedMotion ? ' is-static' : ''}`} aria-labelledby="journey-title">
      <h2 id="journey-title" className="sr-only">
        Where I’ve Lived
      </h2>
      {/* The full route for screen readers; the visual version is the globe. */}
      <ol className="sr-only">
        {journey.map((s) => (
          <li key={s.id}>
            {s.city}, {s.country}: {s.years}
          </li>
        ))}
      </ol>

      <div ref={scrollRef} className="journey-scroll">
        <div className="journey-stage">
          <Suspense fallback={<div className="globe-wrap" aria-hidden="true" />}>
            <JourneyGlobe
              globeRef={globeRef}
              morphRef={morphRef}
              reducedMotion={reducedMotion}
              onShownStopChange={setShownStop}
            />
          </Suspense>

          <div className={`journey-now${stop ? ' is-visible' : ''}`} aria-hidden="true">
            {stop && (
              <>
                <span className="journey-step">
                  {shownStop + 1} / {journey.length}
                </span>
                <span className="journey-years">{stop.years}</span>
                <span className="journey-city">
                  {stop.city}, {stop.country}
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
