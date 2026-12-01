import { useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '../lib/reducedMotion'

interface Props {
  src: string
  poster: string
  alt: string
  width: number
  height: number
}

/**
 * A short, silent screen recording that loops inside the browser frame.
 * - It only downloads and plays while it is on screen, so it costs nothing
 *   further down the page.
 * - It has a pause button (moving content that plays by itself must be
 *   stoppable, WCAG 2.2.2).
 * - With "reduce motion" on, the poster image is shown instead.
 */
export default function ShotVideo({ src, poster, alt, width, height }: Props) {
  const [reducedMotion] = useState(prefersReducedMotion)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [paused, setPaused] = useState(false)
  const pausedRef = useRef(false)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !pausedRef.current) video.play().catch(() => {})
        else video.pause()
      },
      { threshold: 0.25 },
    )
    observer.observe(video)
    return () => observer.disconnect()
  }, [])

  if (reducedMotion) {
    return <img src={poster} alt={alt} width={width} height={height} loading="lazy" decoding="async" />
  }

  const toggle = () => {
    const video = videoRef.current
    if (!video) return
    pausedRef.current = !pausedRef.current
    setPaused(pausedRef.current)
    if (pausedRef.current) video.pause()
    else video.play().catch(() => {})
  }

  return (
    <div className="shot-video">
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        width={width}
        height={height}
        muted
        loop
        playsInline
        preload="none"
        aria-label={alt}
      />
      <button type="button" className="shot-video-toggle" onClick={toggle} aria-pressed={paused}>
        {paused ? 'Play' : 'Pause'}
        <span className="sr-only"> screen recording</span>
      </button>
    </div>
  )
}
