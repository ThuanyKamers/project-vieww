import { useLayoutEffect, useRef, type PointerEvent } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { SlideData } from '../data/slides'
import { prefersReducedMotion } from '../lib/reducedMotion'

gsap.registerPlugin(ScrollTrigger)

const shotUrl = (file: string) => `${import.meta.env.BASE_URL}shots/${file}`

/** Splits "34.6K" into 34.6 and "K" so the number can count up. */
function parseCount(value: string): { number: number; decimals: number; suffix: string } | null {
  const match = /^(\d+(?:[.,]\d+)?)(.*)$/.exec(value)
  if (!match) return null
  const raw = match[1].replace(',', '')
  return {
    number: Number(raw),
    decimals: raw.includes('.') ? raw.split('.')[1].length : 0,
    suffix: match[2],
  }
}

/**
 * One full-screen section: title + big numbers on one side, screenshots
 * in 3D on the other. Everything animates in when the section scrolls
 * into view; nothing animates for users who prefer reduced motion.
 */
export default function Slide({ slide, index }: { slide: SlideData; index: number }) {
  const sectionRef = useRef<HTMLElement>(null)
  const mediaRef = useRef<HTMLDivElement>(null)
  const flipped = index % 2 === 1 // alternate sides so the page has rhythm

  useLayoutEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const timeline = gsap.timeline({
        scrollTrigger: { trigger: section, start: 'top 65%', once: true },
      })
      timeline
        .from(section.querySelectorAll('.slide-text > *'), {
          y: 30,
          autoAlpha: 0,
          duration: 0.6,
          ease: 'power3.out',
          stagger: 0.08,
        })
        .from(
          section.querySelectorAll('.shot'),
          {
            rotateY: flipped ? 35 : -35,
            x: flipped ? -80 : 80,
            autoAlpha: 0,
            duration: 1,
            ease: 'power3.out',
            stagger: 0.15,
          },
          0.1,
        )

      // Numbers count up from zero.
      section.querySelectorAll<HTMLElement>('.stat-value').forEach((el) => {
        const parsed = parseCount(el.dataset.value ?? '')
        if (!parsed) return
        const counter = { n: 0 }
        timeline.to(
          counter,
          {
            n: parsed.number,
            duration: 1.4,
            ease: 'power2.out',
            onUpdate: () => {
              el.textContent =
                counter.n.toLocaleString('en-US', {
                  minimumFractionDigits: parsed.decimals,
                  maximumFractionDigits: parsed.decimals,
                }) + parsed.suffix
            },
          },
          0.3,
        )
      })
    })
    return () => mm.revert()
  }, [flipped])

  /** The screenshots lean toward the mouse. */
  function tilt(event: PointerEvent<HTMLDivElement>) {
    const el = mediaRef.current
    if (!el || event.pointerType !== 'mouse' || prefersReducedMotion()) return
    const rect = el.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width - 0.5
    const y = (event.clientY - rect.top) / rect.height - 0.5
    el.style.setProperty('--tilt-x', `${(-y * 8).toFixed(2)}deg`)
    el.style.setProperty('--tilt-y', `${(x * 10).toFixed(2)}deg`)
  }

  function resetTilt() {
    mediaRef.current?.style.setProperty('--tilt-x', '0deg')
    mediaRef.current?.style.setProperty('--tilt-y', '0deg')
  }

  const titleId = `${slide.id}-title`
  const hasShots = Boolean(slide.shots?.length)

  return (
    <section
      ref={sectionRef}
      id={slide.id}
      className={`slide${flipped ? ' is-flipped' : ''}${hasShots ? '' : ' is-text-only'}`}
      aria-labelledby={titleId}
    >
      <div className="slide-inner">
        <div className="slide-text">
          <p className="eyebrow">{slide.eyebrow}</p>
          <h2 id={titleId}>{slide.title}</h2>
          <dl className="slide-stats">
            {slide.stats.map((stat) => (
              <div key={stat.label} className="stat">
                <dt>{stat.label}</dt>
                <dd className="stat-value" data-value={stat.value}>
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
          {slide.tags && (
            <>
              <p className="slide-tags-title">Self-taught tools</p>
              <ul className="slide-tags">
                {slide.tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
            </>
          )}
          {slide.link && (
            <a className="button" href={slide.link.href} target="_blank" rel="noreferrer">
              {slide.link.label} ↗<span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </div>

        {hasShots && (
          <div ref={mediaRef} className="slide-media" onPointerMove={tilt} onPointerLeave={resetTilt}>
            {slide.shots!.map((shot, i) => (
              <figure key={shot.file} className={`shot shot-${i}`}>
                {shot.url && (
                  <div className="shot-bar" aria-hidden="true">
                    <span className="shot-dots" />
                    <span className="shot-url">{shot.url}</span>
                  </div>
                )}
                <img src={shotUrl(shot.file)} alt={shot.alt} loading="lazy" decoding="async" />
              </figure>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
