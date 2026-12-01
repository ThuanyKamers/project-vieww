import * as THREE from 'three'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import type { Position } from 'geojson'
import landTopology from 'world-atlas/land-110m.json'
import type { Stop } from '../data/journey'
import {
  BALL_END,
  KICK_MIN_WIDTH,
  KICK_SPOT,
  LEG_DURATION,
  OUTRO,
  clamp01,
  lastLegEnd,
  journeyDuration,
  legStart,
  revealTime,
  shownStopAt,
} from './journeyTimeline'

/*
 * Framework-agnostic Three.js scene: a football that turns into the planet,
 * then plays my journey.
 *   - setMorph(p) is driven by scroll: it is a pure function of p, so
 *     scrolling back up turns the planet back into the ball.
 *   - When the morph reaches 1, the journey plays by itself on a clock.
 *     Going back to the ball resets it, so it plays again next time.
 */

export interface JourneyGlobeOptions {
  reducedMotion: boolean
  /** Called when the stop shown in the "now" card changes (-1 = none). */
  onShownStopChange?: (index: number) => void
}

export interface JourneyGlobeHandle {
  setMorph(progress: number): void
  destroy(): void
}

const RADIUS = 1
const FAR = 5.2 // camera distance for the overview (globe ≈ 2/3 of the screen height)
const NEAR = 3.9 // camera distance for short, local moves (the globe stays whole)
const OVERVIEW = { lat: 12, lon: -22 } // final view: Brazil and Europe together
const BALL_START_SCALE = 0.12 // small enough to sit at the player's foot
const TUBE_SEGMENTS = 96
const TUBE_RADIAL = 6
const DOT_COUNT = 16000
const COLORS = { land: 0x7fa08a, ocean: 0x0c1a12, arc: 0x4ade80, head: 0xd9ffe6, marker: 0xf1f5f2 }

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

/** Converts latitude/longitude in degrees to a point on the sphere. */
function latLonToVector3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - lat)
  const theta = THREE.MathUtils.degToRad(lon + 180)
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  )
}

/** Globe rotation that brings `direction` to the front, facing the camera. */
function rotationFor(direction: THREE.Vector3): { x: number; y: number } {
  const d = direction.clone().normalize()
  return { x: Math.asin(d.y), y: Math.PI / 2 - Math.atan2(d.z, -d.x) }
}

/* ---------- The football ---------- */

/**
 * A classic ball is a truncated icosahedron: 12 black pentagons centred on
 * the corners of an icosahedron and 20 white hexagons centred on its faces.
 * Returns those 32 centres as unit vectors (pentagons first).
 */
function footballPanelCentres(): THREE.Vector3[] {
  const phi = (1 + Math.sqrt(5)) / 2
  const corners = [
    [0, 1, phi], [0, -1, phi], [0, 1, -phi], [0, -1, -phi],
    [1, phi, 0], [-1, phi, 0], [1, -phi, 0], [-1, -phi, 0],
    [phi, 0, 1], [-phi, 0, 1], [phi, 0, -1], [-phi, 0, -1],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z))

  // With these coordinates every icosahedron edge has length 2.
  const isEdge = (a: THREE.Vector3, b: THREE.Vector3) => Math.abs(a.distanceTo(b) - 2) < 1e-6
  const faceCentres: THREE.Vector3[] = []
  for (let i = 0; i < corners.length; i++)
    for (let j = i + 1; j < corners.length; j++)
      for (let k = j + 1; k < corners.length; k++)
        if (isEdge(corners[i], corners[j]) && isEdge(corners[j], corners[k]) && isEdge(corners[i], corners[k]))
          faceCentres.push(corners[i].clone().add(corners[j]).add(corners[k]).normalize())

  return [...corners.map((c) => c.normalize()), ...faceCentres]
}

/**
 * The ball pattern is drawn in a shader. For each pixel it finds the closest
 * panel centre (a spherical Voronoi diagram). Pentagons get a small penalty
 * so they come out smaller than hexagons, like on a real ball.
 */
function createBallMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uCentres: { value: footballPanelCentres() },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDirection;
      varying vec3 vNormal;
      void main() {
        vDirection = normalize(position);
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uCentres[32];
      uniform float uOpacity;
      varying vec3 vDirection;
      varying vec3 vNormal;
      const float PENTAGON_PENALTY = 0.0775; // 4.44 degrees, in radians

      void main() {
        vec3 d = normalize(vDirection);
        float best = 10.0;
        float second = 10.0;
        int bestIndex = 0;
        for (int i = 0; i < 32; i++) {
          float angle = acos(clamp(dot(d, uCentres[i]), -1.0, 1.0));
          if (i < 12) angle += PENTAGON_PENALTY;
          if (angle < best) { second = best; best = angle; bestIndex = i; }
          else if (angle < second) { second = angle; }
        }
        vec3 colour = bestIndex < 12 ? vec3(0.08) : vec3(0.94);
        // Where the two closest panels are almost tied, we are on a seam.
        float seam = 1.0 - smoothstep(0.004, 0.014, second - best);
        colour = mix(colour, vec3(0.3), seam);
        float light = 0.45 + 0.55 * max(dot(normalize(vNormal), normalize(vec3(-0.4, 0.5, 0.8))), 0.0);
        gl_FragColor = vec4(colour * light, uOpacity);
      }
    `,
  })
}

/* ---------- The planet ---------- */

/**
 * Draws the world's land onto a hidden 2D canvas (equirectangular map)
 * and returns a function that answers "is this lat/lon on land?".
 */
function createLandMask(): (lat: number, lon: number) => boolean {
  const width = 1024
  const height = 512
  const topology = landTopology as unknown as Topology<{ land: GeometryCollection }>
  const land = feature(topology, topology.objects.land)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return () => false

  const toX = (lon: number) => ((lon + 180) / 360) * width
  const toY = (lat: number) => ((90 - lat) / 180) * height

  const polygons: Position[][][] = []
  for (const f of land.features) {
    const geometry = f.geometry
    if (!geometry) continue
    if (geometry.type === 'Polygon') polygons.push(geometry.coordinates)
    else if (geometry.type === 'MultiPolygon') polygons.push(...geometry.coordinates)
  }

  ctx.fillStyle = '#fff'
  for (const rings of polygons) {
    // Shapes that cross the 180° line are "unwrapped" and drawn three times,
    // shifted by -360°, 0° and +360°, so nothing gets cut off at the edges.
    for (const shift of [-360, 0, 360]) {
      ctx.beginPath()
      for (const ring of rings) {
        let previousLon = ring[0][0]
        let offset = 0
        ring.forEach(([lon, lat], i) => {
          if (i > 0) {
            const delta = lon - previousLon
            if (delta > 180) offset -= 360
            else if (delta < -180) offset += 360
          }
          previousLon = lon
          const x = toX(lon + offset + shift)
          const y = toY(lat)
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        })
        ctx.closePath()
      }
      ctx.fill('evenodd')
    }
  }

  const pixels = ctx.getImageData(0, 0, width, height).data
  return (lat, lon) => {
    const x = Math.min(width - 1, Math.max(0, Math.floor(toX(lon))))
    const y = Math.min(height - 1, Math.max(0, Math.floor(toY(lat))))
    return pixels[(y * width + x) * 4 + 3] > 128
  }
}

/** A small round texture so the land dots are circles, not squares. */
function createDotTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 32
  canvas.height = 32
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(16, 16, 14, 0, Math.PI * 2)
    ctx.fill()
  }
  return new THREE.CanvasTexture(canvas)
}

/**
 * Spreads points evenly over the sphere (Fibonacci spiral) and keeps only
 * the ones that fall on land. Antarctica (below -60°) is skipped.
 */
function createLandDots(material: THREE.PointsMaterial): THREE.Points {
  const isLand = createLandMask()
  const positions: number[] = []
  const goldenAngle = Math.PI * (3 - Math.sqrt(5))

  for (let i = 0; i < DOT_COUNT; i++) {
    const y = 1 - (2 * (i + 0.5)) / DOT_COUNT
    const lat = THREE.MathUtils.radToDeg(Math.asin(y))
    if (lat < -60) continue
    const lon = (THREE.MathUtils.radToDeg(i * goldenAngle) % 360) - 180
    if (!isLand(lat, lon)) continue
    const point = latLonToVector3(lat, lon, RADIUS)
    positions.push(point.x, point.y, point.z)
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  return new THREE.Points(geometry, material)
}

/* ---------- The journey ---------- */

interface Leg {
  from: THREE.Vector3
  to: THREE.Vector3
  curve: THREE.QuadraticBezierCurve3
  isLocal: boolean
  mesh: THREE.Mesh<THREE.TubeGeometry, THREE.MeshBasicMaterial>
}

interface Place {
  periods: { text: string; revealAt: number }[]
  revealAt: number
  marker: THREE.Mesh
  label: HTMLDivElement
  periodsLine: HTMLElement
  shownPeriods: number
}

export function createJourneyGlobe(
  container: HTMLElement,
  stops: Stop[],
  { reducedMotion, onShownStopChange }: JourneyGlobeOptions,
): JourneyGlobeHandle {
  // Throws if WebGL is not available; the React component shows a fallback.
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setClearColor(0x000000, 0)
  container.appendChild(renderer.domElement)

  const overlay = document.createElement('div')
  overlay.className = 'globe-labels'
  container.appendChild(overlay)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
  camera.position.set(0, 0, FAR)

  const globe = new THREE.Group()
  scene.add(globe)

  // Draw order: ocean, land dots, ball on top. The ocean writes depth,
  // so it hides the dots on the far side of the planet.
  const oceanMaterial = new THREE.MeshBasicMaterial({ color: COLORS.ocean, transparent: true, opacity: 0 })
  const ocean = new THREE.Mesh(new THREE.SphereGeometry(RADIUS * 0.995, 64, 48), oceanMaterial)
  ocean.renderOrder = 0
  globe.add(ocean)

  const dotTexture = createDotTexture()
  const landMaterial = new THREE.PointsMaterial({
    color: COLORS.land,
    size: 0.011,
    map: dotTexture,
    transparent: true,
    opacity: 0,
    alphaTest: 0.02,
    depthWrite: false,
    sizeAttenuation: true,
  })
  const land = createLandDots(landMaterial)
  land.renderOrder = 1
  globe.add(land)

  const ballMaterial = createBallMaterial()
  const ball = new THREE.Mesh(new THREE.SphereGeometry(RADIUS * 1.005, 96, 64), ballMaterial)
  ball.renderOrder = 2
  globe.add(ball)

  // Arcs: one curved tube per move, revealed with setDrawRange.
  // Each arc also bends sideways, a little more for every new leg, so a
  // return trip or a second trip in the same direction never sits on top
  // of an earlier one.
  const legs: Leg[] = stops.slice(1).map((toStop, i) => {
    const fromStop = stops[i]
    const from = latLonToVector3(fromStop.lat, fromStop.lon, RADIUS)
    const to = latLonToVector3(toStop.lat, toStop.lon, RADIUS)
    const angle = from.angleTo(to)
    const isLocal = angle < THREE.MathUtils.degToRad(5)
    const altitude = isLocal ? Math.max(angle * 0.8, 0.004) : 0.12 + (0.5 * angle) / Math.PI

    const peak = from.clone().add(to).normalize().multiplyScalar(RADIUS * (1 + altitude))
    if (!isLocal) {
      // cross(from, to) points to one side of the route; it flips for a return trip.
      const side = from.clone().cross(to).normalize()
      peak.addScaledVector(side, from.distanceTo(to) * (0.18 + 0.11 * i))
    }
    // Control point chosen so the curve's midpoint passes through `peak`.
    const control = peak.clone().multiplyScalar(2).sub(from.clone().add(to).multiplyScalar(0.5))
    const curve = new THREE.QuadraticBezierCurve3(from, control, to)
    const geometry = new THREE.TubeGeometry(curve, TUBE_SEGMENTS, isLocal ? 0.0015 : 0.004, TUBE_RADIAL, false)
    geometry.setDrawRange(0, 0)
    const material = new THREE.MeshBasicMaterial({ color: COLORS.arc, transparent: true })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.renderOrder = 3
    globe.add(mesh)
    return { from, to, curve, isLocal, mesh }
  })

  // A glowing dot that runs at the front of the arc being drawn, to show direction.
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.012, 16, 12),
    new THREE.MeshBasicMaterial({ color: COLORS.head }),
  )
  head.renderOrder = 4
  head.visible = false
  globe.add(head)

  // Places: stops at the same coordinates share one marker and one label.
  const markerGeometry = new THREE.SphereGeometry(0.006, 16, 12)
  const markerMaterial = new THREE.MeshBasicMaterial({ color: COLORS.marker })
  const places = new Map<string, Place>()
  stops.forEach((stop, index) => {
    const revealAt = revealTime(index)
    const key = `${stop.lat},${stop.lon}`
    const existing = places.get(key)
    if (existing) {
      existing.periods.push({ text: stop.years, revealAt })
      return
    }
    const marker = new THREE.Mesh(markerGeometry, markerMaterial)
    marker.position.copy(latLonToVector3(stop.lat, stop.lon, RADIUS * 1.002))
    globe.add(marker)

    const label = document.createElement('div')
    label.className = 'globe-label'
    label.dataset.side = stop.labelSide
    const name = document.createElement('span')
    name.textContent = `${stop.city}, ${stop.country}`
    const periodsLine = document.createElement('small')
    label.append(name, periodsLine)
    overlay.appendChild(label)

    places.set(key, { periods: [{ text: stop.years, revealAt }], revealAt, marker, label, periodsLine, shownPeriods: -1 })
  })

  const startRotation = rotationFor(latLonToVector3(stops[0].lat, stops[0].lon, RADIUS))

  /** Camera distance: zoom in for local moves (and just before one). */
  function distanceAt(current: number, legProgress: number): number {
    if (legs[current].isLocal) return NEAR
    if (legs[current + 1]?.isLocal) return lerp(FAR, NEAR, smoothstep(0.6, 1, legProgress))
    return FAR
  }

  const overviewRotation = rotationFor(latLonToVector3(OVERVIEW.lat, OVERVIEW.lon, RADIUS))
  const endOfLastLeg = lastLegEnd(stops.length)

  /** Arcs, markers and camera for journey time `t` (t < 0: journey not started). */
  function applyJourney(t: number) {
    let current = legs.length - 1
    while (current > 0 && t < legStart(current)) current--
    // 0 → 1 while the camera pulls back at the end to show the whole route.
    const outro = easeInOutCubic(clamp01((t - endOfLastLeg) / (OUTRO - 0.2)))
    head.visible = false

    legs.forEach((leg, i) => {
      const progress = t < 0 ? 0 : easeInOutCubic(clamp01((t - legStart(i)) / LEG_DURATION))
      leg.mesh.geometry.setDrawRange(0, Math.floor(progress * TUBE_SEGMENTS) * TUBE_RADIAL * 6)
      // Only the current leg is bright; earlier legs fade into the background
      // until the outro lights them all up again.
      leg.mesh.material.opacity = i === current ? 1 : lerp(0.22, 1, outro)
      if (t >= 0 && i === current && progress > 0 && progress < 1) {
        head.position.copy(leg.curve.getPoint(progress))
        head.visible = true
      }
    })
    places.forEach((place) => {
      const scale = t < 0 ? 0 : easeOutCubic(clamp01((t - place.revealAt) / 0.35))
      place.marker.scale.setScalar(Math.max(scale, 0.0001))
    })
    if (t < 0 || legs.length === 0) return

    const legProgress = easeInOutCubic(clamp01((t - legStart(current)) / LEG_DURATION))
    const leg = legs[current]
    // The camera follows the head of the arc as it is drawn...
    const follow = rotationFor(leg.from.clone().lerp(leg.to, legProgress))
    // ...and at the end turns to the overview (shortest way round).
    const dy = Math.atan2(Math.sin(overviewRotation.y - follow.y), Math.cos(overviewRotation.y - follow.y))
    globe.rotation.set(lerp(follow.x, overviewRotation.x, outro), follow.y + dy * outro, 0)
    camera.position.z = lerp(distanceAt(current, legProgress), FAR, outro)
  }

  const duration = journeyDuration(stops.length)
  let morph = reducedMotion ? 1 : 0 // 0 = small ball, 1 = planet (from scroll)
  let t = reducedMotion ? duration : -1 // journey clock in seconds, -1 = not started

  // Where the ball waits to be kicked: the KICK_SPOT point of the screen,
  // projected onto the z = 0 plane the globe lives on.
  const ballStart = new THREE.Vector3()
  const origin = new THREE.Vector3()
  function updateBallStart() {
    if (container.clientWidth < KICK_MIN_WIDTH) {
      ballStart.set(0, 0, 0)
      return
    }
    const view = camera.clone()
    view.position.set(0, 0, FAR)
    view.updateMatrixWorld()
    const point = new THREE.Vector3(KICK_SPOT.x * 2 - 1, -(KICK_SPOT.y * 2 - 1), 0.5).unproject(view)
    const direction = point.sub(view.position).normalize()
    ballStart.copy(view.position).addScaledVector(direction, -view.position.z / direction.z)
  }

  /** Puts everything where it belongs for the current morph and journey time. */
  function update() {
    // 1. The ball flies from the player's foot to the centre in an arc,
    //    growing, and keeps spinning until it lands on Florianópolis.
    const flight = easeOutCubic(clamp01(morph / (BALL_END * 0.85)))
    globe.position.lerpVectors(ballStart, origin, flight)
    globe.position.y += Math.sin(Math.PI * flight) * 0.45
    globe.scale.setScalar(lerp(BALL_START_SCALE, 1, easeOutCubic(clamp01(morph / BALL_END))))
    const spin = easeInOutCubic(morph)
    globe.rotation.set(lerp(-0.5, startRotation.x, spin), startRotation.y - (1 - spin) * Math.PI * 4, 0)
    camera.position.z = FAR

    // 2. Ball fades out while the planet fades in.
    const fade = smoothstep(BALL_END, 1, morph)
    ballMaterial.uniforms.uOpacity.value = 1 - fade
    ball.visible = fade < 1
    oceanMaterial.opacity = fade
    landMaterial.opacity = fade
    ocean.visible = land.visible = fade > 0

    // 3. The journey (overrides rotation and camera once it starts).
    applyJourney(t)
  }

  let shownStop = -2
  function notifyShownStop() {
    const next = shownStopAt(t, stops.length)
    if (next !== shownStop) {
      shownStop = next
      onShownStopChange?.(next)
    }
  }

  let frameId = 0
  let lastFrame = 0

  function tick(now: number) {
    t = Math.min(duration, t + Math.min(0.05, (now - lastFrame) / 1000))
    lastFrame = now
    render()
    frameId = t < duration ? requestAnimationFrame(tick) : 0
  }

  function startJourney() {
    if (frameId || t >= duration) return
    if (t < 0) t = 0
    lastFrame = performance.now()
    frameId = requestAnimationFrame(tick)
  }

  function resetJourney() {
    if (frameId) cancelAnimationFrame(frameId)
    frameId = 0
    t = -1
  }

  const worldPosition = new THREE.Vector3()
  const normal = new THREE.Vector3()
  const toCamera = new THREE.Vector3()

  /** Positions the HTML labels over their markers. */
  function updateLabels() {
    const width = container.clientWidth
    const height = container.clientHeight
    toCamera.copy(camera.position).normalize()
    places.forEach((place) => {
      place.marker.getWorldPosition(worldPosition)
      const facingCamera = normal.copy(worldPosition).normalize().dot(toCamera) > 0.15
      worldPosition.project(camera)
      place.label.style.left = `${(worldPosition.x * 0.5 + 0.5) * width}px`
      place.label.style.top = `${(-worldPosition.y * 0.5 + 0.5) * height}px`
      place.label.classList.toggle('is-visible', facingCamera && t >= place.revealAt)

      const count = place.periods.filter((p) => t >= p.revealAt).length
      if (count !== place.shownPeriods) {
        place.shownPeriods = count
        place.periodsLine.textContent = place.periods
          .slice(0, Math.max(count, 1))
          .map((p) => p.text)
          .join(' · ')
      }
    })
  }

  function render() {
    update()
    renderer.render(scene, camera)
    updateLabels()
    notifyShownStop()
  }

  function resize() {
    const width = container.clientWidth
    const height = container.clientHeight
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    // In portrait (phones) keep a 35° field of view across the *width*,
    // so the globe is never cut off at the sides.
    camera.fov =
      camera.aspect < 1
        ? Math.min(75, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(17.5)) / camera.aspect)))
        : 35
    camera.updateProjectionMatrix()
    updateBallStart()
    render()
  }

  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(container)
  resize()

  return {
    setMorph(next) {
      if (reducedMotion) return
      morph = clamp01(next)
      if (morph >= 1) startJourney()
      else if (morph < 0.98 && t >= 0) resetJourney() // small margin so scroll jitter doesn't restart it
      render()
    },
    destroy() {
      resetJourney()
      resizeObserver.disconnect()
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
          object.geometry.dispose()
          const materials = Array.isArray(object.material) ? object.material : [object.material]
          materials.forEach((material: THREE.Material) => material.dispose())
        }
      })
      dotTexture.dispose()
      renderer.dispose()
      renderer.domElement.remove()
      overlay.remove()
    },
  }
}
