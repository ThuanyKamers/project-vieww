import Hero from './components/Hero'
import JourneySection from './components/JourneySection'
import Slide from './components/Slide'
import { slides } from './data/slides'

export default function App() {
  return (
    <>
      <Hero />
      <main>
        <JourneySection />
        {slides.map((slide, index) => (
          <Slide key={slide.id} slide={slide} index={index} />
        ))}
      </main>
    </>
  )
}
