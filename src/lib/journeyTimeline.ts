/*
 * Timing for the journey section, with no Three.js, so the page can use it
 * without loading the 3D code.
 *
 * Scroll controls the football → planet morph (0 → 1):
 *   0 → BALL_END   the ball grows and spins
 *   BALL_END → 1   the ball fades into the planet
 * When the planet is complete, the journey plays by itself (time in seconds).
 */

export const BALL_END = 0.55
export const INTRO = 0.6 // seconds on the planet before the first arc
export const LEG_DURATION = 2.2
export const LEG_GAP = 0.6

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

/** When leg `index` (stop index → index + 1) starts, in seconds. */
export const legStart = (index: number) => INTRO + index * (LEG_DURATION + LEG_GAP)

/** When stop `index` lands: the first one at once, the others when their arc arrives. */
export const revealTime = (index: number) => (index === 0 ? 0 : legStart(index - 1) + LEG_DURATION)

export const OUTRO = 1.4 // seconds to pull back and show the whole route

/** When the last arc lands. */
export const lastLegEnd = (stopCount: number) => legStart(Math.max(stopCount - 2, 0)) + LEG_DURATION

export function journeyDuration(stopCount: number): number {
  return lastLegEnd(stopCount) + OUTRO
}

/**
 * Stop to show in the "now" card at time `t`: a destination appears as soon
 * as the arc takes off toward it. -1 before the journey starts.
 */
export function shownStopAt(t: number, stopCount: number): number {
  if (t < 0) return -1
  let shown = 0
  for (let i = 1; i < stopCount; i++) if (t >= legStart(i - 1)) shown = i
  return shown
}

/* ---------- The kick (before the morph) ---------- */

/** Where the ball sits on screen before it is kicked, as fractions of the stage. */
export const KICK_SPOT = { x: 0.3, y: 0.75 }
/** Below this stage width there's no room for the player; the ball starts in the middle. */
export const KICK_MIN_WIDTH = 700

/** Scroll progress (0 → 1 of the section) at which the player's kick ends. */
export const KICK_END = 0.2
/** The foot touches the ball 75% of the way through the kick; the flight starts there. */
export const KICK_CONTACT = KICK_END * 0.75
/** Scroll distance the ball → planet morph takes, after contact. */
export const MORPH_SPAN = 0.5
