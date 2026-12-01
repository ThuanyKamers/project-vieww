/*
 * The player's kick as a few key poses (angles in degrees). Any scroll
 * progress between two poses is a smooth blend of the two, so scrolling
 * back up plays the kick in reverse.
 *
 * SVG angles turn clockwise, and the player faces right: a negative thigh
 * angle swings the leg forward, a positive one pulls it back.
 */

interface Pose {
  t: number
  thigh: number
  shin: number
  lean: number
  armBack: number
  armFront: number
}

const POSES: Pose[] = [
  { t: 0, thigh: 0, shin: 0, lean: 0, armBack: 15, armFront: -15 }, // standing
  { t: 0.55, thigh: 40, shin: 80, lean: -5, armBack: -45, armFront: 40 }, // wind-up
  { t: 0.75, thigh: -40, shin: -5, lean: 4, armBack: 30, armFront: -40 }, // contact
  { t: 1, thigh: -80, shin: -10, lean: 8, armBack: 40, armFront: -55 }, // follow-through
]

// Pivot points in the SVG's own coordinates (see Kicker.tsx).
const PIVOTS = {
  lean: '88 294', // the standing foot
  thigh: '110 186', // the hip
  shin: '110 238', // the knee
  armBack: '84 92', // shoulders
  armFront: '116 92',
} as const

const smooth = (x: number) => x * x * (3 - 2 * x)

function poseAt(progress: number): Omit<Pose, 't'> {
  const p = Math.min(1, Math.max(0, progress))
  let i = 0
  while (i < POSES.length - 2 && p > POSES[i + 1].t) i++
  const a = POSES[i]
  const b = POSES[i + 1]
  const k = smooth((p - a.t) / (b.t - a.t))
  const mix = (x: number, y: number) => x + (y - x) * k
  return {
    thigh: mix(a.thigh, b.thigh),
    shin: mix(a.shin, b.shin),
    lean: mix(a.lean, b.lean),
    armBack: mix(a.armBack, b.armBack),
    armFront: mix(a.armFront, b.armFront),
  }
}

/** Rotates each body part of the SVG player for this point of the kick. */
export function applyKickerPose(svg: SVGSVGElement, progress: number) {
  const pose = poseAt(progress)
  for (const part of Object.keys(PIVOTS) as (keyof typeof PIVOTS)[]) {
    svg.querySelector(`[data-part="${part}"]`)?.setAttribute('transform', `rotate(${pose[part].toFixed(2)} ${PIVOTS[part]})`)
  }
}
