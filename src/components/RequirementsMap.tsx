import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { requirements, type Evidence, type Requirement } from '../data/requirements'
import { prefersReducedMotion } from '../lib/reducedMotion'
import Icon from './Icon'

gsap.registerPlugin(ScrollTrigger)

function EvidenceLink({ text, href }: Evidence) {
  if (!href) return <>{text}</>
  const external = href.startsWith('http')
  return (
    <a href={href} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>
      {text}
      {external && <span className="sr-only"> (opens in a new tab)</span>}
    </a>
  )
}

/**
 * A card that tilts toward the mouse in 3D and flips over on click
 * to show the proof. Front = one big badge, back = the details.
 */
function RequirementCard({ item }: { item: Requirement }) {
  const [flipped, setFlipped] = useState(false)
  const tiltRef = useRef<HTMLDivElement>(null)
  const frontButtonRef = useRef<HTMLButtonElement>(null)
  const backHeadingRef = useRef<HTMLHeadingElement>(null)
  const userFlipped = useRef(false)

  // Move keyboard focus to the side that is now visible.
  useEffect(() => {
    if (!userFlipped.current) return
    if (flipped) backHeadingRef.current?.focus()
    else frontButtonRef.current?.focus()
  }, [flipped])

  function flip(next: boolean) {
    userFlipped.current = true
    setFlipped(next)
  }

  function tilt(event: PointerEvent<HTMLDivElement>) {
    const el = tiltRef.current
    if (!el || event.pointerType !== 'mouse' || prefersReducedMotion()) return
    const rect = el.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width - 0.5
    const y = (event.clientY - rect.top) / rect.height - 0.5
    el.style.setProperty('--tilt-x', `${(-y * 10).toFixed(2)}deg`)
    el.style.setProperty('--tilt-y', `${(x * 12).toFixed(2)}deg`)
  }

  function resetTilt() {
    tiltRef.current?.style.setProperty('--tilt-x', '0deg')
    tiltRef.current?.style.setProperty('--tilt-y', '0deg')
  }

  const backId = `req-back-${item.id}`
  const classes = ['req-card', item.kind === 'bonus' && 'is-bonus', item.status === 'not-yet' && 'is-not-yet']
    .filter(Boolean)
    .join(' ')

  return (
    <li className={classes}>
      <div ref={tiltRef} className="req-tilt" onPointerMove={tilt} onPointerLeave={resetTilt}>
        <div className={`req-inner${flipped ? ' is-flipped' : ''}`}>
          <div className="req-face req-front" inert={flipped}>
            <button
              ref={frontButtonRef}
              type="button"
              className="req-flip"
              aria-expanded={flipped}
              aria-controls={backId}
              onClick={() => flip(true)}
            >
              <span className="req-icon">
                <Icon name={item.icon} />
              </span>
              <span className="req-badge">{item.badge}</span>
              <span className="req-need">{item.need}</span>
              <span className="req-tags">
                {item.kind === 'bonus' && <span className="tag">Nice to have</span>}
                {item.status === 'not-yet' && <span className="tag tag-muted">Not yet</span>}
              </span>
              <span className="req-hint" aria-hidden="true">
                See proof ↻
              </span>
            </button>
          </div>

          <div id={backId} className="req-face req-back" inert={!flipped}>
            <h3 ref={backHeadingRef} tabIndex={-1}>
              {item.need}
            </h3>
            <ul>
              {item.evidence.map((evidence) => (
                <li key={evidence.text}>
                  <EvidenceLink {...evidence} />
                </li>
              ))}
            </ul>
            <button type="button" className="req-back-button" onClick={() => flip(false)}>
              ↺ Back
            </button>
          </div>
        </div>
      </div>
    </li>
  )
}

export default function RequirementsMap() {
  const sectionRef = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const section = sectionRef.current
    if (!section) return

    // Cards rise into place in a wave as the grid scrolls into view.
    // gsap.matchMedia skips this entirely for users who prefer reduced motion.
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from(section.querySelectorAll('.req-card'), {
        y: 40,
        rotateX: -25,
        autoAlpha: 0,
        duration: 0.7,
        ease: 'power3.out',
        stagger: { each: 0.06, from: 'start' },
        scrollTrigger: { trigger: section.querySelector('.req-grid'), start: 'top 80%', once: true },
      })
    })
    return () => mm.revert()
  }, [])

  return (
    <section ref={sectionRef} className="section" aria-labelledby="requirements-title">
      <div className="section-inner">
        <p className="eyebrow">The job ad, mapped</p>
        <h2 id="requirements-title">What you need → what I bring</h2>
        <p className="section-hint">Click a card to see the proof.</p>
        <ul className="req-grid">
          {requirements.map((item) => (
            <RequirementCard key={item.id} item={item} />
          ))}
        </ul>
      </div>
    </section>
  )
}
