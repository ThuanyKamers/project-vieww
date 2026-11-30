import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { prefersReducedMotion } from './reducedMotion'

gsap.registerPlugin(ScrollTrigger)

/**
 * Smooth, eased scrolling with Lenis, driven by GSAP's ticker so
 * ScrollTrigger and Lenis stay on the same frame. Skipped for users
 * who prefer reduced motion. Returns a cleanup function.
 */
export function startSmoothScroll(): () => void {
  if (prefersReducedMotion()) return () => {}

  const lenis = new Lenis({ duration: 1.1, smoothWheel: true })
  lenis.on('scroll', ScrollTrigger.update)

  const raf = (time: number) => lenis.raf(time * 1000) // GSAP gives seconds, Lenis wants ms
  gsap.ticker.add(raf)
  gsap.ticker.lagSmoothing(0)

  return () => {
    gsap.ticker.remove(raf)
    lenis.destroy()
  }
}
