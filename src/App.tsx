import { Fragment } from 'react'
import Hero from './components/Hero'
import JourneySection from './components/JourneySection'
import Slide from './components/Slide'
import VideoPipeline from './components/VideoPipeline'
import AiStatement from './components/AiStatement'
import Contact from './components/Contact'
import { slides } from './data/slides'

export default function App() {
  return (
    <>
      <Hero />
      <main>
        <JourneySection />
        {slides.map((slide, index) => (
          <Fragment key={slide.id}>
            <Slide slide={slide} index={index} />
            {/* The network section comes right after "Git, PRs, CI/CD & docs". */}
            {slide.id === 'git' && <VideoPipeline />}
          </Fragment>
        ))}
        <AiStatement />
        <Contact />
      </main>
    </>
  )
}
