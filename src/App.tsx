import { lazy, Suspense, useEffect } from 'react'
import Hero from './components/Hero'
import LineupSection, { type LineupEntry } from './components/LineupSection'
import Slide from './components/Slide'
import AiStatement from './components/AiStatement'
import Contact from './components/Contact'
import { slides, type SlideData } from './data/slides'
import { loadVideoPipeline, preloadHeavySections } from './lib/preload'
import { startSmoothScroll } from './lib/smoothScroll'

// Below the fold and uses an extra GSAP plugin, so it gets its own chunk.
const VideoPipeline = lazy(loadVideoPipeline)

type Section = { kind: 'slide'; slide: SlideData } | { kind: 'pipeline' }

// The page order, built once at module level instead of on every render.
// The network section goes right after "Git, PRs, CI/CD & docs".
const SECTIONS: Section[] = slides.flatMap((slide): Section[] =>
  slide.id === 'git' ? [{ kind: 'slide', slide }, { kind: 'pipeline' }] : [{ kind: 'slide', slide }],
)

/** Shirt-number style index for each section: 01, 02, … */
const kitNumber = (index: number) => String(index + 1).padStart(2, '0')

// The lineup: one player per section, wearing that section's number.
// "How I Work With AI" comes after the numbered sections, so it wears 10.
const LINEUP: LineupEntry[] = [
  ...SECTIONS.map((section, index) => ({
    id: section.kind === 'slide' ? section.slide.id : 'pipeline',
    number: kitNumber(index),
  })),
  { id: 'ai', number: kitNumber(SECTIONS.length) },
]

export default function App() {
  useEffect(() => preloadHeavySections(), [])
  useEffect(() => startSmoothScroll(), [])

  return (
    <>
      <a className="skip-link" href="#content">
        Skip to Content
      </a>
      <Hero />
      <main id="content">
        <LineupSection entries={LINEUP} />
        {SECTIONS.map((section, index) =>
          section.kind === 'slide' ? (
            <Slide key={section.slide.id} slide={section.slide} index={index} number={kitNumber(index)} />
          ) : (
            <Suspense key="pipeline" fallback={<div className="pipeline-placeholder" aria-hidden="true" />}>
              <VideoPipeline number={kitNumber(index)} />
            </Suspense>
          ),
        )}
        <AiStatement />
        <Contact />
      </main>
    </>
  )
}
