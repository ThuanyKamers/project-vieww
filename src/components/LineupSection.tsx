import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { prefersReducedMotion } from '../lib/reducedMotion'
import { applyKickerPose } from '../lib/kickerPose'
import Kicker from './Kicker'

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin)

export interface LineupEntry {
  /** id of the section the player links to */
  id: string
  /** the section's shirt number, e.g. "03" */
  number: string
}

/** Short names for each point of the job ad, by section id. */
const NAMES: Record<string, string> = {
  animation: 'Web animation',
  frontends: 'Complex frontends',
  ux: 'UX research',
  git: 'Git, PRs & CI',
  pipeline: 'Network models',
  video: 'Video',
  auth: 'Auth0',
  english: 'English',
  bonus: 'Svelte',
  ai: 'Working with AI',
}

/**
 * Where each player stands, in % of the pitch (attacking to the right):
 * a 4-3-3, with the strongest points up front.
 */
const POSITIONS: Record<string, { x: number; y: number }> = {
  animation: { x: 76, y: 22 },
  frontends: { x: 80, y: 50 },
  video: { x: 76, y: 78 },
  ux: { x: 52, y: 25 },
  git: { x: 40, y: 50 }, // a step back, so the ball can sit on the centre spot
  pipeline: { x: 52, y: 75 },
  auth: { x: 24, y: 16 },
  english: { x: 20, y: 38 },
  bonus: { x: 20, y: 62 },
  ai: { x: 24, y: 84 },
}

/**
 * The lineup: a player kicks the ball onto the pitch, and the team walks
 * on. Each player is one point of the job ad and links to its section, so
 * this doubles as the page's table of contents.
 */
export default function LineupSection({ entries }: { entries: LineupEntry[] }) {
  const [reducedMotion] = useState(prefersReducedMotion)
  const sectionRef = useRef<HTMLElement>(null)
  const kickerRef = useRef<SVGSVGElement>(null)
  const ballRef = useRef<HTMLDivElement>(null)
  const pitchRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const section = sectionRef.current
    const ball = ballRef.current
    const pitch = pitchRef.current
    if (reducedMotion || !section || !ball || !pitch) return

    const kicker = kickerRef.current
    const players = section.querySelectorAll<HTMLElement>('.player')
    const lines = section.querySelectorAll<SVGGeometryElement>('.lineup-line')
    let tl: gsap.core.Timeline | null = null

    function reset() {
      tl?.kill()
      if (kicker) applyKickerPose(kicker, 0)
      gsap.set(ball, { autoAlpha: 0, x: 0, y: 0, xPercent: -50, yPercent: -50, scale: 1, rotation: 0 })
      gsap.set(players, { autoAlpha: 0, scale: 0.4, y: 12 })
      lines.forEach((line) => {
        const length = line.getTotalLength()
        gsap.set(line, { strokeDasharray: length, strokeDashoffset: length })
      })
    }

    function play() {
      reset()
      const stage = section!.querySelector<HTMLElement>('.lineup-stage')!.getBoundingClientRect()
      const field = pitch!.getBoundingClientRect()
      const end = { x: field.left - stage.left + field.width / 2, y: field.top - stage.top + field.height / 2 }

      // The ball starts at the kicking foot (190, 252 in the 240 × 300 drawing);
      // on phones, where the player is hidden, it drops in from above.
      let start = { x: end.x, y: end.y - field.height * 0.9 }
      const kickerBox = kicker?.getBoundingClientRect()
      if (kicker && kickerBox && kickerBox.width > 0) {
        start = {
          x: kickerBox.left - stage.left + (190 / 240) * kickerBox.width,
          y: kickerBox.top - stage.top + (252 / 300) * kickerBox.height,
        }
      }
      const peak = { x: (start.x + end.x) / 2, y: Math.min(start.y, end.y) - field.height * 0.45 }
      const pose = { p: 0 }

      tl = gsap.timeline({ delay: 0.2 })
      tl.set(ball, { x: start.x, y: start.y, autoAlpha: 1 })
      if (kicker) {
        // Wind up and kick: the foot meets the ball 75% of the way through.
        tl.to(pose, { p: 1, duration: 1, ease: 'none', onUpdate: () => applyKickerPose(kicker, pose.p) }, 0)
      }
      const contact = kicker ? 0.75 : 0
      tl.to(
        ball,
        {
          motionPath: { path: [start, peak, end], curviness: 1.2 },
          rotation: 720,
          scale: 0.8,
          duration: 1,
          ease: 'power1.out',
        },
        contact,
      )
        // The pitch draws itself while the ball is in the air.
        .to(lines, { strokeDashoffset: 0, duration: 1, ease: 'power2.out', stagger: 0.05 }, contact)
        // A small bounce on the centre spot.
        .to(ball, { y: '-=18', duration: 0.18, ease: 'power1.out' }, contact + 1)
        .to(ball, { y: '+=18', duration: 0.22, ease: 'bounce.out' }, contact + 1.18)
        // The team walks on, one by one.
        .to(players, { autoAlpha: 1, scale: 1, y: 0, duration: 0.45, ease: 'back.out(2)', stagger: 0.09 }, contact + 1.3)
      if (kicker) {
        const back = { p: 1 }
        tl.to(back, { p: 0, duration: 0.6, ease: 'power1.inOut', onUpdate: () => applyKickerPose(kicker, back.p) }, contact + 1.4)
      }
    }

    reset()
    const trigger = ScrollTrigger.create({
      trigger: section,
      start: 'top 55%',
      onEnter: play,
      // Scrolled back above the section: reset, so it plays again next time.
      onLeaveBack: reset,
    })
    return () => {
      tl?.kill()
      trigger.kill()
    }
  }, [reducedMotion])

  return (
    <section ref={sectionRef} id="lineup" className={`lineup${reducedMotion ? ' is-static' : ''}`} aria-labelledby="lineup-title">
      <div className="lineup-head">
        <p className="eyebrow">The lineup</p>
        <h2 id="lineup-title">Every Point of the Job Ad, on the Pitch</h2>
      </div>

      <div className="lineup-stage">
        {reducedMotion ? null : <Kicker ref={kickerRef} />}

        <div ref={pitchRef} className="lineup-pitch">
          <svg className="lineup-lines is-landscape" viewBox="0 0 1050 680" aria-hidden="true">
            <rect className="lineup-line" x="5" y="5" width="1040" height="670" />
            <line className="lineup-line" x1="525" y1="5" x2="525" y2="675" />
            <circle className="lineup-line" cx="525" cy="340" r="91.5" />
            <rect className="lineup-line" x="5" y="138.5" width="165" height="403" />
            <rect className="lineup-line" x="880" y="138.5" width="165" height="403" />
            <rect className="lineup-line" x="5" y="248.5" width="55" height="183" />
            <rect className="lineup-line" x="990" y="248.5" width="55" height="183" />
            <circle className="lineup-spot" cx="525" cy="340" r="4" />
          </svg>
          {/* The same pitch standing up, for phones. */}
          <svg className="lineup-lines is-portrait" viewBox="0 0 680 1050" aria-hidden="true">
            <rect className="lineup-line" x="5" y="5" width="670" height="1040" />
            <line className="lineup-line" x1="5" y1="525" x2="675" y2="525" />
            <circle className="lineup-line" cx="340" cy="525" r="91.5" />
            <rect className="lineup-line" x="138.5" y="5" width="403" height="165" />
            <rect className="lineup-line" x="138.5" y="880" width="403" height="165" />
            <rect className="lineup-line" x="248.5" y="5" width="183" height="55" />
            <rect className="lineup-line" x="248.5" y="990" width="183" height="55" />
            <circle className="lineup-spot" cx="340" cy="525" r="4" />
          </svg>

          <ol className="lineup-players">
            {entries.map((entry) => {
              const at = POSITIONS[entry.id]
              if (!at) return null
              return (
                <li key={entry.id} className="player" style={{ left: `${at.x}%`, top: `${at.y}%`, '--px': `${at.x}%`, '--py': `${at.y}%` } as CSSProperties}>
                  <a href={`#${entry.id}`}>
                    <span className="player-shirt" aria-hidden="true">
                      {entry.number}
                    </span>
                    <span className="player-name">{NAMES[entry.id]}</span>
                  </a>
                </li>
              )
            })}
          </ol>
        </div>

        {/* A plain round ball, drawn by me: white with a few dark patches. */}
        <div ref={ballRef} className="lineup-ball" aria-hidden="true">
          <svg viewBox="0 0 40 40">
            <circle cx="20" cy="20" r="18" fill="#f1f5f2" stroke="#0c1a12" strokeWidth="1.5" />
            <path d="M20 13 l6 4.5 -2.3 7 h-7.4 l-2.3 -7z" fill="#0c1a12" />
            <path d="M20 2.5 v6 M34 13 l-5 3 M30 33 l-3.5 -4.5 M10 33 l3.5 -4.5 M6 13 l5 3" stroke="#0c1a12" strokeWidth="1.5" />
          </svg>
        </div>
      </div>
    </section>
  )
}
