import JourneySection from './components/JourneySection'
import RequirementsMap from './components/RequirementsMap'

export default function App() {
  return (
    <main>
      <section className="hero" aria-labelledby="hero-title">
        <h1 id="hero-title">Thuany Kamers</h1>
        <p className="hero-role">Frontend Developer: animation, UX and video</p>
        <p className="hero-note">This page is under construction.</p>
      </section>
      <RequirementsMap />
      <JourneySection />
    </main>
  )
}
