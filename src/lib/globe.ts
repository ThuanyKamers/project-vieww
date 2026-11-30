import * as THREE from 'three'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import type { Position } from 'geojson'
import landTopology from 'world-atlas/land-110m.json'
import type { Stop } from '../data/journey'

/*
 * Framework-agnostic Three.js globe. React (or Svelte) only creates it,
 * tells it when it is visible, and destroys it.
 */

export interface JourneyGlobeOptions {
  reducedMotion: boolean
}

export interface JourneyGlobeHandle {
  play(): void
  replay(): void
  setVisible(visible: boolean): void
  destroy(): void
}

const RADIUS = 1
const FAR = 3.6 // camera distance for the overview
const NEAR = 1.7 // camera distance for short, local moves
const INTRO = 0.6 // seconds before the first arc starts
const LEG_DURATION = 1.8
const LEG_GAP = 0.5
const TUBE_SEGMENTS = 96
const TUBE_RADIAL = 6
const DOT_COUNT = 16000
const OVERVIEW = { lat: 15, lon: -25 } // fits Brazil and Europe on screen
const COLORS = { land: 0x5b6780, ocean: 0x0f141d, arc: 0x7cc4ff, marker: 0xf2f4f8 }

const legStart = (index: number) => INTRO + index * (LEG_DURATION + LEG_GAP)
const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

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

/**
 * Draws the world's land shapes onto a hidden 2D canvas (equirectangular map)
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
function createLandDots(texture: THREE.Texture): THREE.Points {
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
  const material = new THREE.PointsMaterial({
    color: COLORS.land,
    size: 0.011,
    map: texture,
    alphaTest: 0.5,
    sizeAttenuation: true,
  })
  return new THREE.Points(geometry, material)
}

interface Leg {
  from: THREE.Vector3
  to: THREE.Vector3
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
  scale: number
  targetScale: number
}

export function createJourneyGlobe(
  container: HTMLElement,
  stops: Stop[],
  { reducedMotion }: JourneyGlobeOptions,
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

  // A dark sphere just under the dots hides the dots on the far side.
  globe.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(RADIUS * 0.995, 64, 48),
      new THREE.MeshBasicMaterial({ color: COLORS.ocean }),
    ),
  )
  const dotTexture = createDotTexture()
  globe.add(createLandDots(dotTexture))

  // Arcs: one curved tube per move, revealed over time with setDrawRange.
  const arcMaterial = new THREE.MeshBasicMaterial({ color: COLORS.arc })
  const legs: Leg[] = stops.slice(1).map((toStop, i) => {
    const fromStop = stops[i]
    const from = latLonToVector3(fromStop.lat, fromStop.lon, RADIUS)
    const to = latLonToVector3(toStop.lat, toStop.lon, RADIUS)
    const angle = from.angleTo(to)
    const isLocal = angle < THREE.MathUtils.degToRad(5)
    const isReturn = stops.slice(0, i).some((s) => s.lat === toStop.lat && s.lon === toStop.lon)
    // A return trip flies higher so it doesn't sit on top of the outbound arc.
    const altitude = isLocal
      ? Math.max(angle * 0.8, 0.004)
      : (0.12 + (0.5 * angle) / Math.PI) * (isReturn ? 1.7 : 1)

    const peak = from.clone().add(to).normalize().multiplyScalar(RADIUS * (1 + altitude))
    // Control point chosen so the curve's midpoint passes through `peak`.
    const control = peak.clone().multiplyScalar(2).sub(from.clone().add(to).multiplyScalar(0.5))
    const curve = new THREE.QuadraticBezierCurve3(from, control, to)
    const geometry = new THREE.TubeGeometry(curve, TUBE_SEGMENTS, isLocal ? 0.0015 : 0.004, TUBE_RADIAL, false)
    geometry.setDrawRange(0, 0)
    const mesh = new THREE.Mesh(geometry, arcMaterial)
    globe.add(mesh)
    return { from, to, isLocal, mesh }
  })

  // Places: stops at the same coordinates share one marker and one label.
  const markerGeometry = new THREE.SphereGeometry(0.006, 16, 12)
  const markerMaterial = new THREE.MeshBasicMaterial({ color: COLORS.marker })
  const places = new Map<string, Place>()
  stops.forEach((stop, index) => {
    const revealAt = index === 0 ? 0 : legStart(index - 1) + LEG_DURATION
    const key = `${stop.lat},${stop.lon}`
    const existing = places.get(key)
    if (existing) {
      existing.periods.push({ text: stop.years, revealAt })
      return
    }
    const marker = new THREE.Mesh(markerGeometry, markerMaterial)
    marker.position.copy(latLonToVector3(stop.lat, stop.lon, RADIUS * 1.002))
    marker.scale.setScalar(0.0001)
    globe.add(marker)

    const label = document.createElement('div')
    label.className = 'globe-label'
    label.dataset.side = stop.labelSide
    const name = document.createElement('span')
    name.textContent = `${stop.city}, ${stop.country}`
    const periodsLine = document.createElement('small')
    label.append(name, periodsLine)
    overlay.appendChild(label)

    places.set(key, {
      periods: [{ text: stop.years, revealAt }],
      revealAt,
      marker,
      label,
      periodsLine,
      shownPeriods: -1,
      scale: 0,
      targetScale: 0,
    })
  })

  const firstPoint = latLonToVector3(stops[0].lat, stops[0].lon, RADIUS)
  const overviewPoint = latLonToVector3(OVERVIEW.lat, OVERVIEW.lon, RADIUS)
  let targetRotation = rotationFor(reducedMotion ? overviewPoint : firstPoint)
  let targetDistance = FAR
  globe.rotation.set(targetRotation.x, targetRotation.y, 0)

  /** Sets arcs, markers and camera targets for time `t` (in seconds). */
  function applyTimeline(t: number) {
    legs.forEach((leg, i) => {
      const progress = easeInOutCubic(clamp01((t - legStart(i)) / LEG_DURATION))
      const segments = Math.floor(progress * TUBE_SEGMENTS)
      leg.mesh.geometry.setDrawRange(0, segments * TUBE_RADIAL * 6)
    })
    places.forEach((place) => {
      place.targetScale = t >= place.revealAt ? 1 : 0
    })

    if (reducedMotion) return

    if (legs.length === 0 || t < legStart(0)) {
      targetRotation = rotationFor(firstPoint)
      targetDistance = FAR
      return
    }
    let current = legs.length - 1
    while (current > 0 && t < legStart(current)) current--
    const progress = easeInOutCubic(clamp01((t - legStart(current)) / LEG_DURATION))
    const leg = legs[current]
    // The camera follows the head of the arc as it is drawn.
    targetRotation = rotationFor(leg.from.clone().lerp(leg.to, progress))
    const next = legs[current + 1]
    targetDistance = leg.isLocal || (next?.isLocal && progress > 0.85) ? NEAR : FAR
  }

  /** Eases the real values toward their targets (frame-rate independent). */
  function smooth(dt: number) {
    const k = 1 - Math.exp(-dt * 3)
    globe.rotation.x += (targetRotation.x - globe.rotation.x) * k
    const dy = targetRotation.y - globe.rotation.y
    globe.rotation.y += Math.atan2(Math.sin(dy), Math.cos(dy)) * k // shortest way round
    camera.position.z += (targetDistance - camera.position.z) * k

    const markerK = 1 - Math.exp(-dt * 8)
    places.forEach((place) => {
      place.scale += (place.targetScale - place.scale) * markerK
      place.marker.scale.setScalar(Math.max(place.scale, 0.0001))
    })
  }

  function snap() {
    globe.rotation.set(targetRotation.x, targetRotation.y, 0)
    camera.position.z = targetDistance
    places.forEach((place) => {
      place.scale = place.targetScale
      place.marker.scale.setScalar(Math.max(place.scale, 0.0001))
    })
  }

  const worldPosition = new THREE.Vector3()
  const normal = new THREE.Vector3()
  const toCamera = new THREE.Vector3()

  /** Positions the HTML labels over their markers. */
  function updateLabels(t: number) {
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

  let elapsed = 0
  let started = false
  let visible = false
  let frameId = 0
  let lastFrame = 0
  const endTime = legStart(Math.max(legs.length - 1, 0)) + LEG_DURATION + 2

  function render() {
    renderer.render(scene, camera)
    updateLabels(reducedMotion ? Number.POSITIVE_INFINITY : elapsed)
  }

  function loop(now: number) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000)
    lastFrame = now
    elapsed += dt
    applyTimeline(elapsed)
    smooth(dt)
    render()
    // The animation stops by itself when the journey is over (and while off-screen).
    frameId = elapsed < endTime && visible ? requestAnimationFrame(loop) : 0
  }

  function start() {
    if (frameId || reducedMotion || !started || !visible || elapsed >= endTime) return
    lastFrame = performance.now()
    frameId = requestAnimationFrame(loop)
  }

  function stop() {
    if (frameId) cancelAnimationFrame(frameId)
    frameId = 0
  }

  function resize() {
    const width = container.clientWidth
    const height = container.clientHeight
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    if (!frameId) render()
  }

  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(container)

  applyTimeline(reducedMotion ? Number.POSITIVE_INFINITY : 0)
  snap()
  resize()

  return {
    play() {
      started = true
      start()
    },
    replay() {
      if (reducedMotion) return
      elapsed = 0
      started = true
      start()
    },
    setVisible(isVisible) {
      visible = isVisible
      if (isVisible) start()
      else stop()
    },
    destroy() {
      stop()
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
