import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'

/**
 * Opening screen: a football pitch drawn to scale (105 × 68 m, 1 unit = 10 cm),
 * tilted in 3D with CSS. GSAP "draws" each line by animating its stroke dash.
 */
export default function Hero() {
  const heroRef = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const hero = heroRef.current
    if (!hero) return
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const lines = hero.querySelectorAll<SVGGeometryElement>('.pitch-line')
      lines.forEach((line) => {
        const length = line.getTotalLength()
        gsap.set(line, { strokeDasharray: length, strokeDashoffset: length })
      })
      gsap.to(lines, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut', stagger: 0.07, delay: 0.2 })
      gsap.from(hero.querySelectorAll('.hero-content > *'), {
        y: 24,
        autoAlpha: 0,
        duration: 0.8,
        ease: 'power3.out',
        stagger: 0.12,
        delay: 0.5,
      })
    })
    return () => mm.revert()
  }, [])

  return (
    <header ref={heroRef} className="hero">
      <svg className="hero-pitch" viewBox="-10 -10 1070 700" fill="none" aria-hidden="true">
        <g stroke="currentColor" strokeWidth="2.5">
          <rect className="pitch-line" x="0" y="0" width="1050" height="680" />
          <line className="pitch-line" x1="525" y1="0" x2="525" y2="680" />
          <circle className="pitch-line" cx="525" cy="340" r="91.5" />
          <rect className="pitch-line" x="0" y="138.5" width="165" height="403" />
          <rect className="pitch-line" x="0" y="248.4" width="55" height="183.2" />
          <path className="pitch-line" d="M165 266.87 A91.5 91.5 0 0 1 165 413.13" />
          <rect className="pitch-line" x="885" y="138.5" width="165" height="403" />
          <rect className="pitch-line" x="995" y="248.4" width="55" height="183.2" />
          <path className="pitch-line" d="M885 266.87 A91.5 91.5 0 0 0 885 413.13" />
        </g>
        <g fill="currentColor">
          <circle cx="525" cy="340" r="4" />
          <circle cx="110" cy="340" r="3.5" />
          <circle cx="940" cy="340" r="3.5" />
        </g>
      </svg>

      <div className="hero-content">
        <p className="eyebrow">Frontend Developer</p>
        <h1 translate="no">Thuany Kamers</h1>
        <p className="hero-role">Animation · UX · Video</p>
        <p className="hero-since">Building for the web since I was 11.</p>
      </div>
    </header>
  )
}
