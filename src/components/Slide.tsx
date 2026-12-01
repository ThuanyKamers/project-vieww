import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { SlideData } from '../data/slides'
import ShotVideo from './ShotVideo'

gsap.registerPlugin(ScrollTrigger)

const shotUrl = (file: string) => `${import.meta.env.BASE_URL}shots/${file}`
const COUNT_PATTERN = /^(\d+(?:[.,]\d+)?)(.*)$/

/** Splits "34.6K" into 34.6 and "K" so the number can count up. */
function parseCount(value: string): { number: number; decimals: number; suffix: string } | null {
  // Years (like 2018) stay as they are: counting up to them would look odd.
  if (/^(19|20)\d{2}$/.test(value)) return null
  const match = COUNT_PATTERN.exec(value)
  if (!match) return null
  const raw = match[1].replace(',', '')
  return {
    number: Number(raw),
    decimals: raw.includes('.') ? raw.split('.')[1].length : 0,
    suffix: match[2],
  }
}

interface Props {
  slide: SlideData
  /** Position on the page: alternates the layout. */
  index: number
  /** Shirt-number style label, e.g. "07". */
  number: string
}

/**
 * One full-screen section: title and big numbers on one side, screenshots
 * in 3D on the other. The only motion is the numbers counting up, so the
 * page's real "moments" (pitch, ball → planet, pipeline) stand out.
 */
export default function Slide({ slide, index, number }: Props) {
  const sectionRef = useRef<HTMLElement>(null)
  const flipped = index % 2 === 1 // alternate sides so the page has rhythm

  useLayoutEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      section.querySelectorAll<HTMLElement>('.stat-count').forEach((el) => {
        const parsed = parseCount(el.dataset.value ?? '')
        if (!parsed) return
        const format = (n: number) =>
          new Intl.NumberFormat('en-US', {
            minimumFractionDigits: parsed.decimals,
            maximumFractionDigits: parsed.decimals,
          }).format(n) + parsed.suffix
        const counter = { n: 0 }
        gsap.to(counter, {
          n: parsed.number,
          duration: 1.4,
          ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 85%', once: true },
          onStart: () => {
            el.textContent = format(0)
          },
          onUpdate: () => {
            el.textContent = format(counter.n)
          },
        })
      })
    })
    return () => mm.revert()
  }, [])

  const titleId = `${slide.id}-title`
  const shots = slide.shots ?? []
  const hasMedia = shots.length > 0 || Boolean(slide.languages)
  const classes = ['slide', flipped ? 'is-flipped' : '', hasMedia ? '' : 'is-text-only'].filter(Boolean).join(' ')

  return (
    <section ref={sectionRef} id={slide.id} className={classes} aria-labelledby={titleId}>
      <span className="kit-number" aria-hidden="true">
        {number}
      </span>
      <div className="slide-inner">
        <div className="slide-text">
          <p className="eyebrow">{slide.eyebrow}</p>
          <h2 id={titleId}>{slide.title}</h2>
          <dl className="slide-stats">
            {slide.stats.map((stat) => (
              <div key={stat.label} className="stat">
                <dt>{stat.label}</dt>
                <dd>
                  {/* The animated number is hidden from screen readers; they get the final value. */}
                  <span className="stat-count" data-value={stat.value} aria-hidden="true">
                    {stat.value}
                  </span>
                  <span className="sr-only">{stat.value}</span>
                </dd>
              </div>
            ))}
          </dl>
          {slide.tags ? (
            <>
              <p className="slide-tags-title">{slide.tagsTitle ?? 'Tools'}</p>
              <ul className="slide-tags" translate="no">
                {slide.tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
            </>
          ) : null}
          {slide.link ? (
            <a className="button" href={slide.link.href} target="_blank" rel="noreferrer">
              {slide.link.label} ↗<span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : null}
        </div>

        {slide.languages ? (
          <ul className="languages" aria-label="Languages">
            {slide.languages.map((lang) => (
              <li key={lang.name} className="language">
                <span className="language-name">{lang.name}</span>
                <span className="language-level">{lang.level}</span>
              </li>
            ))}
          </ul>
        ) : null}

        {shots.length ? (
          <div className="slide-media">
            {shots.map((shot, i) => (
              <figure
                key={shot.file}
                className={`shot shot-${i}${shot.tall ? ' is-tall' : ''}`}
                style={shot.maxWidth ? { maxWidth: shot.maxWidth } : undefined}
              >
                {shot.url ? (
                  <div className="shot-bar" aria-hidden="true">
                    <span className="shot-dots" />
                    <span className="shot-url" translate="no">
                      {shot.url}
                    </span>
                  </div>
                ) : null}
                {shot.video ? (
                  <ShotVideo
                    src={shotUrl(shot.video)}
                    poster={shotUrl(shot.file)}
                    alt={shot.alt}
                    width={shot.width}
                    height={shot.height}
                  />
                ) : (
                  <img
                    src={shotUrl(shot.file)}
                    alt={shot.alt}
                    width={shot.width}
                    height={shot.height}
                    loading="lazy"
                    decoding="async"
                  />
                )}
              </figure>
            ))}
          </div>
        ) : null}
      </div>

      {slide.ticker ? (
        <div className="ticker">
          <p className="slide-tags-title">{slide.ticker.title}</p>
          <div className="ticker-window">
            {/* The list is drawn twice so the loop has no gap; screen readers get it once. */}
            <ul className="ticker-track">
              {slide.ticker.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <ul className="ticker-track" aria-hidden="true">
              {slide.ticker.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      {slide.gallery ? (
        <ul className="tool-gallery" aria-label="Tools I taught myself">
          {slide.gallery.map((tool) => (
            <li key={tool.file}>
              <img
                src={shotUrl(tool.file)}
                alt={`${tool.name} interface`}
                width={tool.width}
                height={tool.height}
                loading="lazy"
                decoding="async"
              />
              <span className="tool-name" translate="no">
                {tool.name}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
