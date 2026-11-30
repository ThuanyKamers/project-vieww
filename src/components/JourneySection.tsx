import { lazy, Suspense } from 'react'
import { journey } from '../data/journey'

// Three.js is large, so the globe is split into its own chunk and loaded
// only when this section renders. The rest of the page stays fast.
const JourneyGlobe = lazy(() => import('./JourneyGlobe'))

export default function JourneySection() {
  return (
    <section className="section" aria-labelledby="journey-title">
      <div className="section-inner journey-grid">
        <div>
          <p className="eyebrow">Demo · Three.js</p>
          <h2 id="journey-title">From Florianópolis to the Cologne area</h2>
          <p>
            The places I have lived, drawn as arcs on a 3D globe. The land is a field of dots sampled from an open
            world map, and the camera follows each arc as it is drawn.
          </p>
          <ol className="journey-list">
            {journey.map((stop) => (
              <li key={stop.id}>
                <span>
                  {stop.city}, {stop.country}
                </span>
                <span className="journey-years">{stop.years}</span>
              </li>
            ))}
          </ol>
        </div>
        <Suspense fallback={<div className="globe-wrap" aria-hidden="true" />}>
          <JourneyGlobe />
        </Suspense>
      </div>
    </section>
  )
}
