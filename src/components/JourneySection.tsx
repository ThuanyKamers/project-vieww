import { lazy, Suspense, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { journey } from '../data/journey'
import type { JourneyGlobeHandle } from '../lib/globe'
import { KICK_CONTACT, KICK_END, KICK_SPOT, MORPH_SPAN, clamp01 } from '../lib/journeyTimeline'
import { applyKickerPose } from '../lib/kickerPose'
import Kicker from './Kicker'
import { prefersReducedMotion } from '../lib/reducedMotion'
import { loadJourneyGlobe } from '../lib/preload'

gsap.registerPlugin(ScrollTrigger)

// Three.js is large, so the globe is split into its own chunk and loaded
// only when this section renders. The rest of the page stays fast.
const JourneyGlobe = lazy(loadJourneyGlobe)

/**
 * When the section comes into view, the scene plays by itself: a player
 * kicks the ball, the ball flies and morphs into the planet, then the
 * journey plays. Scrolling back above the section resets it.
 */
export default function JourneySection() {
  const [reducedMotion] = useState(prefersReducedMotion)
  const scrollRef = useRef<HTMLDivElement>(null)
  const globeRef = useRef<JourneyGlobeHandle | null>(null)
  const morphRef = useRef(reducedMotion ? 1 : 0)
  const kickerRef = useRef<SVGSVGElement>(null)
  const [shownStop, setShownStop] = useState(reducedMotion ? journey.length - 1 : -1)

  useLayoutEffect(() => {
    const scroller = scrollRef.current
    if (reducedMotion || !scroller) return

    const kicker = kickerRef.current
    if (kicker) applyKickerPose(kicker, 0)

    // The whole scene plays by itself once the section is on screen:
    // kick → ball flies and becomes the planet → the journey (started by the globe).
    const state = { progress: 0 }
    const apply = () => {
      const p = state.progress
      // 1. The player winds up and kicks; the ball leaves the foot at contact.
      if (kicker) {
        applyKickerPose(kicker, p / KICK_END)
        kicker.style.opacity = String(1 - clamp01((p - KICK_END) / 0.08))
      }
      // 2. From contact, the ball flies, grows and becomes the planet.
      morphRef.current = clamp01((p - KICK_CONTACT) / MORPH_SPAN)
      globeRef.current?.setMorph(morphRef.current)
    }

    let play: gsap.core.Tween | null = null
    const trigger = ScrollTrigger.create({
      trigger: scroller,
      start: 'top 40%',
      onEnter: () => {
        if (state.progress > 0) return
        play = gsap.to(state, {
          progress: KICK_CONTACT + MORPH_SPAN,
          duration: 3.6,
          delay: 0.3,
          ease: 'none', // each part already has its own easing
          onUpdate: apply,
        })
      },
      // Scrolled back above the section: reset, so it plays again next time.
      onLeaveBack: () => {
        play?.kill()
        state.progress = 0
        apply()
      },
    })

    return () => {
      play?.kill()
      trigger.kill()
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
        <div
          className="journey-stage"
          style={{ '--kick-x': `${KICK_SPOT.x * 100}%`, '--kick-y': `${KICK_SPOT.y * 100}%` } as CSSProperties}
        >
          {reducedMotion ? null : <Kicker ref={kickerRef} />}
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
