import * as THREE from 'three'

/*
 * The network section as two small 3D scenes:
 *
 * 1. The pipeline: a broadcast camera, a server rack, an analysis chip, an
 *    API router and the panel in the browser, joined by arched tubes.
 *    Glowing packets run along each tube (green video, amber data). Now and
 *    then a packet on the SRT link is lost and falls off: SRT runs over UDP,
 *    so the video keeps going without it.
 * 2. TCP vs UDP: two lanes send packets 1–5 and both lose packet 3.
 *
 * Text (names, protocols, packet numbers) is HTML laid over the canvas, so
 * it stays sharp and readable at any size.
 */

export interface Scene3D {
  setPlaying(playing: boolean): void
  destroy(): void
}

export interface PipelineScene3D extends Scene3D {
  /** Highlights one link (by id) and moves the camera to it; null shows everything. */
  setStep(linkId: string | null): void
}

type Kind = 'video' | 'data' | 'frames'

const COLORS = {
  video: 0x4ade80,
  data: 0xfbbf24,
  frames: 0x7fa08a,
  lost: 0xf87171,
  body: 0x173022,
  dark: 0x0a1510,
  screen: 0x07120c,
  edge: 0x3d6b4e,
  grid: 0x1c3326,
  page: 0x07100b,
}

/* ---------- Shared stage: renderer, camera, labels, loop ---------- */

interface Label {
  el: HTMLElement
  at: THREE.Vector3
  offset?: THREE.Vector3
}

interface StageOptions {
  cameraHome: THREE.Vector3
  center: THREE.Vector3
  /** Horizontal field of view to keep in frame, in degrees. */
  width: number
  sway: number
}

function createStage(container: HTMLElement, options: StageOptions) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setClearColor(0x000000, 0)
  renderer.domElement.setAttribute('aria-hidden', 'true')
  container.appendChild(renderer.domElement)

  const layer = document.createElement('div')
  layer.className = 'p3-labels'
  layer.setAttribute('aria-hidden', 'true')
  container.appendChild(layer)

  const scene = new THREE.Scene()
  // The pitch fades into the page instead of ending in a hard edge.
  scene.fog = new THREE.Fog(COLORS.page, 8, 14)
  scene.add(new THREE.HemisphereLight(0xd9ffe6, COLORS.page, 1.1))
  const sun = new THREE.DirectionalLight(0xffffff, 1.6)
  sun.position.set(3, 6, 5)
  scene.add(sun)

  const grid = new THREE.GridHelper(16, 32, COLORS.grid, COLORS.grid)
  scene.add(grid)

  const camera = new THREE.PerspectiveCamera(35, 2, 0.1, 100)
  const labels: Label[] = []
  const projected = new THREE.Vector3()

  function addLabel(className: string, html: string, at: THREE.Vector3, offset?: THREE.Vector3) {
    const el = document.createElement('div')
    el.className = className
    el.innerHTML = html
    layer.appendChild(el)
    labels.push({ el, at, offset })
    return el
  }

  let time = 0
  let onFrame: (time: number) => void = () => {}

  // Where the camera looks and how close it is; eased towards the target.
  const focus = { center: options.center.clone(), zoom: 1 }
  const target = { center: options.center.clone(), zoom: 1 }
  const offset = new THREE.Vector3()
  let easing = 0

  function render() {
    focus.center.lerp(target.center, 0.08)
    focus.zoom += (target.zoom - focus.zoom) * 0.08
    // A slow sway of the camera around the scene, so it reads as 3D.
    offset.copy(options.cameraHome).sub(options.center).multiplyScalar(focus.zoom)
    offset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, Math.sin(time * 0.18) * options.sway)
    camera.position.copy(focus.center).add(offset)
    camera.lookAt(focus.center)
    onFrame(time)
    renderer.render(scene, camera)
    const width = container.clientWidth
    const height = container.clientHeight
    for (const label of labels) {
      projected.copy(label.at)
      if (label.offset) projected.add(label.offset)
      projected.project(camera)
      label.el.style.transform = `translate(-50%, -50%) translate(${((projected.x + 1) / 2) * width}px, ${((1 - projected.y) / 2) * height}px)`
    }
  }

  let frame = 0
  let last = 0
  let playing = false
  function tick(now: number) {
    // Time only moves while playing; a paused scene can still ease the camera.
    if (playing) time += Math.min(0.05, (now - last) / 1000)
    last = now
    render()
    if (easing > 0) easing--
    frame = playing || easing > 0 ? requestAnimationFrame(tick) : 0
  }

  function setFocus(center: THREE.Vector3, zoom: number) {
    target.center.copy(center)
    target.zoom = zoom
    easing = 90
    if (!frame) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }

  function resize() {
    const width = container.clientWidth
    const height = container.clientHeight
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    // Keep the whole width of the scene in view, also on narrow screens.
    const horizontal = THREE.MathUtils.degToRad(options.width)
    camera.fov = THREE.MathUtils.clamp(
      THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(horizontal / 2) / camera.aspect)),
      28,
      80,
    )
    camera.updateProjectionMatrix()
    render()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(container)

  const handle: Scene3D = {
    setPlaying(next) {
      if (next === playing) return
      playing = next
      if (playing && !frame) {
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    },
    destroy() {
      cancelAnimationFrame(frame)
      frame = 0
      observer.disconnect()
      const textures = new Set<THREE.Texture>()
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments || object instanceof THREE.Sprite) {
          if (!(object instanceof THREE.Sprite)) object.geometry.dispose()
          const material = object.material as THREE.Material | THREE.Material[]
          for (const m of Array.isArray(material) ? material : [material]) {
            if ('map' in m && m.map instanceof THREE.Texture) textures.add(m.map)
            m.dispose()
          }
        }
      })
      textures.forEach((t) => t.dispose())
      renderer.dispose()
      renderer.domElement.remove()
      layer.remove()
    },
  }

  return {
    scene,
    addLabel,
    setOnFrame(cb: (time: number) => void) {
      onFrame = cb
      resize()
    },
    setFocus,
    render,
    handle,
  }
}

/* ---------- Small helpers to build objects ---------- */

const bodyMaterial = () => new THREE.MeshStandardMaterial({ color: COLORS.body, roughness: 0.55, metalness: 0.25 })
const darkMaterial = () => new THREE.MeshStandardMaterial({ color: COLORS.dark, roughness: 0.7, metalness: 0.2 })
const glowMaterial = (color: number) => new THREE.MeshBasicMaterial({ color, transparent: true })
const edgeMaterial = new THREE.LineBasicMaterial({ color: COLORS.edge })

/** A mesh with a thin outline, the look of every object here. */
function part(geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0, outline = true) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  if (outline) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 30), edgeMaterial))
  return mesh
}

/** A thin rod from one point to another (tripod legs, antennas). */
function rod(from: THREE.Vector3, to: THREE.Vector3, radius: number, material: THREE.Material) {
  const direction = to.clone().sub(from)
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), 8), material)
  mesh.position.copy(from).addScaledVector(direction, 0.5)
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize())
  return mesh
}

/** A soft round glow, drawn once on a canvas, used behind every packet. */
function glowTexture() {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.3, 'rgba(255,255,255,0.45)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  return new THREE.CanvasTexture(canvas)
}

function makePacket(scene: THREE.Scene, glow: THREE.Texture, color: number, radius: number) {
  const material = new THREE.MeshBasicMaterial({ color, transparent: true })
  const dot = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 14), material)
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glow, color, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }),
  )
  halo.scale.setScalar(radius * 6)
  dot.add(halo)
  scene.add(dot)
  return {
    dot,
    set(colorHex: number, opacity: number) {
      material.color.setHex(colorHex)
      halo.material.color.setHex(colorHex)
      material.opacity = opacity
      halo.material.opacity = 0.8 * opacity
    },
  }
}

/* ---------- The objects ---------- */

/** A broadcast camera on a tripod, lens pointing along +x. */
function makeCamera() {
  const g = new THREE.Group()
  const body = bodyMaterial()
  g.add(part(new THREE.BoxGeometry(1.0, 0.55, 0.5), body, 0, 1.05, 0))
  const lens = part(new THREE.CylinderGeometry(0.17, 0.21, 0.45, 20), darkMaterial(), 0.7, 1.05, 0)
  lens.rotation.z = Math.PI / 2
  g.add(lens)
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), glowMaterial(COLORS.video))
  glass.position.set(0.93, 1.05, 0)
  glass.rotation.y = Math.PI / 2
  ;(glass.material as THREE.MeshBasicMaterial).opacity = 0.55
  g.add(glass)
  g.add(part(new THREE.BoxGeometry(0.32, 0.18, 0.26), body, -0.25, 1.42, 0))
  const rec = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), glowMaterial(COLORS.lost))
  rec.position.set(0.3, 1.24, 0.26)
  g.add(rec)
  // Tripod
  const metal = darkMaterial()
  g.add(part(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 12), metal, 0, 0.72, 0))
  const top = new THREE.Vector3(0, 0.68, 0)
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5
    g.add(rod(top, new THREE.Vector3(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45), 0.025, metal))
  }
  return { group: g, rec }
}

/** A server rack with blinking lights on the front (+z). */
function makeServer() {
  const g = new THREE.Group()
  g.add(part(new THREE.BoxGeometry(1.1, 1.4, 0.8), bodyMaterial(), 0, 0.7, 0))
  const leds: THREE.Mesh[] = []
  for (let i = 0; i < 4; i++) {
    const y = 0.25 + i * 0.3
    g.add(part(new THREE.BoxGeometry(0.95, 0.2, 0.03), darkMaterial(), 0, y, 0.41))
    const led = new THREE.Mesh(new THREE.CircleGeometry(0.035, 12), glowMaterial(COLORS.video))
    led.position.set(0.36, y, 0.43)
    g.add(led)
    leds.push(led)
  }
  return { group: g, leds }
}

/** The analysis service as a chip on a board; its core pulses. */
function makeChip() {
  const g = new THREE.Group()
  g.add(part(new THREE.BoxGeometry(1.5, 0.06, 1.5), darkMaterial(), 0, 0.03, 0))
  g.add(part(new THREE.BoxGeometry(0.95, 0.2, 0.95), bodyMaterial(), 0, 0.16, 0))
  const pin = new THREE.BoxGeometry(0.07, 0.04, 0.18)
  const metal = new THREE.MeshStandardMaterial({ color: 0x8fb39b, metalness: 0.7, roughness: 0.4 })
  for (let i = 0; i < 5; i++) {
    const p = -0.36 + i * 0.18
    for (const [x, z, turn] of [
      [p, 0.57, 0],
      [p, -0.57, 0],
      [0.57, p, 1],
      [-0.57, p, 1],
    ]) {
      const m = new THREE.Mesh(pin, metal)
      m.position.set(x, 0.09, z)
      if (turn) m.rotation.y = Math.PI / 2
      g.add(m)
    }
  }
  const core = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), glowMaterial(COLORS.frames))
  core.rotation.x = -Math.PI / 2
  core.position.y = 0.265
  g.add(core)
  return { group: g, core }
}

/** The API as a router: ports on the front, two antennas, a row of lights. */
function makeRouter() {
  const g = new THREE.Group()
  g.add(part(new THREE.BoxGeometry(1.2, 0.32, 0.8), bodyMaterial(), 0, 0.18, 0))
  for (let i = 0; i < 4; i++) {
    g.add(part(new THREE.BoxGeometry(0.16, 0.1, 0.03), darkMaterial(), -0.36 + i * 0.24, 0.16, 0.41, false))
  }
  const metal = darkMaterial()
  g.add(rod(new THREE.Vector3(-0.42, 0.34, -0.28), new THREE.Vector3(-0.55, 1.0, -0.36), 0.03, metal))
  g.add(rod(new THREE.Vector3(0.42, 0.34, -0.28), new THREE.Vector3(0.55, 1.0, -0.36), 0.03, metal))
  const leds: THREE.Mesh[] = []
  for (let i = 0; i < 3; i++) {
    const led = new THREE.Mesh(new THREE.CircleGeometry(0.03, 12), glowMaterial(COLORS.data))
    led.position.set(0.3 + i * 0.1, 0.36, 0.25)
    led.rotation.x = -Math.PI / 2
    g.add(led)
    leds.push(led)
  }
  return { group: g, leds }
}

/** The panel in the browser: a screen with live video on top, data bars below. */
function makePanel() {
  const g = new THREE.Group()
  g.add(part(new THREE.BoxGeometry(1.7, 2.4, 0.12), bodyMaterial(), 0, 1.2, 0))
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.8), new THREE.MeshBasicMaterial({ color: COLORS.screen }))
  screen.position.set(0, 1.75, 0.065)
  g.add(screen)
  const play = new THREE.Mesh(new THREE.CircleGeometry(0.16, 3), glowMaterial(COLORS.video))
  play.position.set(0.02, 1.75, 0.07)
  g.add(play)
  const live = new THREE.Mesh(new THREE.CircleGeometry(0.04, 16), glowMaterial(COLORS.lost))
  live.position.set(-0.6, 2.06, 0.07)
  g.add(live)
  const barMaterial = glowMaterial(COLORS.data)
  const bars: THREE.Mesh[] = []
  for (let i = 0; i < 4; i++) {
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 1), barMaterial)
    bar.position.set(-0.45 + i * 0.3, 0.55, 0.065)
    g.add(bar)
    bars.push(bar)
  }
  return { group: g, live, bars }
}

/* ---------- Scene 1: the pipeline ---------- */

interface LinkDef {
  id: string
  kind: Kind
  label: string
  note?: string
  /** Seconds a packet takes to cross: WebRTC is the fastest hop. */
  duration: number
  from: THREE.Vector3
  to: THREE.Vector3
  /** How high the tube arches. */
  lift: number
}

const LINKS: LinkDef[] = [
  { id: 'srt', kind: 'video', label: 'SRT', note: 'live video over UDP', duration: 1.6,
    from: new THREE.Vector3(-3.25, 1.05, -1.4), to: new THREE.Vector3(-0.6, 1.0, -1.4), lift: 0.5 },
  { id: 'webrtc', kind: 'video', label: 'WebRTC', note: 'sub-second, into the browser', duration: 1.1,
    from: new THREE.Vector3(0.6, 1.0, -1.4), to: new THREE.Vector3(3.55, 1.7, -0.1), lift: 0.5 },
  { id: 'frames', kind: 'frames', label: 'frames', duration: 1.8,
    from: new THREE.Vector3(-0.3, 0.4, -1.0), to: new THREE.Vector3(-3.95, 0.3, 0.9), lift: 0.8 },
  { id: 'grpc', kind: 'data', label: 'gRPC', note: 'fast, typed calls between services', duration: 1.4,
    from: new THREE.Vector3(-3.45, 0.2, 1.4), to: new THREE.Vector3(-0.62, 0.2, 1.4), lift: 0.7 },
  { id: 'rest', kind: 'data', label: 'REST', note: 'JSON over HTTP', duration: 1.4,
    from: new THREE.Vector3(0.62, 0.2, 1.4), to: new THREE.Vector3(3.55, 0.6, 0.15), lift: 0.6 },
]

const PACKETS_PER_LINK = 3
/** Every LOSS_EVERY-th trip of the first SRT packet, it gets lost halfway. */
const LOSS_EVERY = 3

export function createPipelineScene(container: HTMLElement): PipelineScene3D | null {
  let stage: ReturnType<typeof createStage>
  try {
    stage = createStage(container, {
      cameraHome: new THREE.Vector3(0, 5.6, 8.4),
      center: new THREE.Vector3(0, 0.85, -0.2),
      width: 66,
      sway: 0.28,
    })
  } catch {
    return null
  }
  const { scene, addLabel } = stage

  const nodeLabels: Record<string, HTMLElement> = {}

  const cam = makeCamera()
  cam.group.position.set(-4.2, 0, -1.4)
  scene.add(cam.group)
  nodeLabels.camera = addLabel('p3-node', 'Camera', new THREE.Vector3(-4.2, 1.85, -1.4))

  const server = makeServer()
  server.group.position.set(0, 0, -1.4)
  scene.add(server.group)
  nodeLabels.server = addLabel('p3-node', 'Video server', new THREE.Vector3(0, 1.75, -1.4))

  const chip = makeChip()
  chip.group.position.set(-4.2, 0, 1.4)
  scene.add(chip.group)
  nodeLabels.analysis = addLabel('p3-node', 'Analysis', new THREE.Vector3(-4.2, -0.15, 2.3))

  const router = makeRouter()
  router.group.position.set(0, 0, 1.4)
  scene.add(router.group)
  nodeLabels.api = addLabel('p3-node', 'API', new THREE.Vector3(0, -0.15, 2.0))

  const panel = makePanel()
  panel.group.position.set(4.3, 0, 0)
  panel.group.rotation.y = -0.45
  scene.add(panel.group)
  nodeLabels.panel = addLabel('p3-node', 'Your panel', new THREE.Vector3(4.3, 2.65, 0))

  // Links: an arched curve each, drawn as a thin tube, with packets on it.
  const glow = glowTexture()
  const links = LINKS.map((def) => {
    const mid = def.from.clone().lerp(def.to, 0.5)
    mid.y += def.lift
    const curve = new THREE.QuadraticBezierCurve3(def.from, mid, def.to)
    const tubeMaterial = new THREE.MeshBasicMaterial({ color: COLORS[def.kind], transparent: true, opacity: 0.35 })
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, def.kind === 'frames' ? 0.015 : 0.025, 6, false), tubeMaterial))
    // The frames label sits nearer Analysis, out of the way of SRT.
    const top = curve.getPoint(def.kind === 'frames' ? 0.72 : 0.5)
    const text =
      def.kind === 'frames'
        ? def.label
        : `<strong class="p3-proto p3-${def.kind}">${def.label}</strong><span>${def.note}</span>`
    const labelEl = addLabel('p3-link', text, top.clone().setY(top.y + 0.38))
    const packets = Array.from({ length: PACKETS_PER_LINK }, () => makePacket(scene, glow, COLORS[def.kind], 0.075))
    return { def, curve, packets, tubeMaterial, labelEl, dim: 1 }
  })

  const lostAt = links[0].curve.getPoint(0.5)
  const lostNote = addLabel('p3-lost', 'packet lost · the video keeps going', lostAt.clone().setY(lostAt.y + 1.0))

  /** Which blocks each link joins, to light up their names with it. */
  const ENDS: Record<string, [string, string]> = {
    srt: ['camera', 'server'],
    webrtc: ['server', 'panel'],
    frames: ['server', 'analysis'],
    grpc: ['analysis', 'api'],
    rest: ['api', 'panel'],
  }
  let step: string | null = null

  stage.setOnFrame((time) => {
    let lostVisible = false
    // Ease each link towards full or dimmed, depending on the step shown.
    for (const link of links) {
      const goal = step === null || step === link.def.id ? 1 : 0.12
      link.dim += (goal - link.dim) * 0.12
      link.tubeMaterial.opacity = step === link.def.id ? 0.85 : 0.35 * link.dim
    }
    for (const link of links) {
      link.packets.forEach((packet, i) => {
        const trips = time / link.def.duration + i / PACKETS_PER_LINK
        const t = trips % 1
        const isLost = link.def.id === 'srt' && i === 0 && Math.floor(trips) % LOSS_EVERY === 0 && t > 0.5
        if (isLost) {
          // Falls off the tube, turns red and fades: UDP doesn't send it again.
          const fall = (t - 0.5) * link.def.duration
          packet.dot.position.copy(lostAt)
          packet.dot.position.y -= 1.4 * fall * fall
          packet.dot.scale.setScalar(1.5)
          packet.set(COLORS.lost, Math.max(0, 1 - fall / (link.def.duration * 0.5)) * link.dim)
          lostVisible = true
        } else {
          link.curve.getPoint(t, packet.dot.position)
          packet.dot.scale.setScalar(1)
          // Fade in at the start and out at the end of each trip.
          packet.set(COLORS[link.def.kind], Math.min(1, t / 0.08, (1 - t) / 0.08) * link.dim)
        }
      })
    }
    lostNote.classList.toggle('is-visible', lostVisible && (step === null || step === 'srt'))

    // Everything is "live": lights blink, the chip thinks, the data moves.
    cam.rec.visible = Math.sin(time * 4) > -0.2
    panel.live.visible = Math.sin(time * 5) > -0.3
    server.leds.forEach((led, i) => (led.visible = Math.sin(time * 6 + i * 2.1) > -0.4))
    router.leds.forEach((led, i) => (led.visible = Math.sin(time * 7 + i * 1.3) > 0))
    ;(chip.core.material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.3 * (1 + Math.sin(time * 3)) / 2
    panel.bars.forEach((bar, i) => {
      const h = 0.35 + 0.25 * (1 + Math.sin(time * 1.3 + i * 1.7))
      bar.scale.y = h
      bar.position.y = 0.25 + h / 2
    })
  })

  const home = new THREE.Vector3(0, 0.85, -0.2)
  return {
    ...stage.handle,
    setStep(next) {
      step = next
      for (const link of links) link.labelEl.classList.toggle('is-dim', next !== null && next !== link.def.id)
      const lit = next ? ENDS[next] : null
      for (const [id, el] of Object.entries(nodeLabels)) el.classList.toggle('is-dim', lit !== null && !lit.includes(id))
      if (!next) {
        stage.setFocus(home, 1)
        return
      }
      // Move in on the middle of the highlighted link.
      const link = links.find((l) => l.def.id === next)!
      const middle = link.curve.getPoint(0.5)
      stage.setFocus(new THREE.Vector3(middle.x * 0.75, 0.6, middle.z * 0.6 - 0.2), 0.72)
    },
  }
}

/* ---------- Scene 2: TCP vs UDP ---------- */

const SEND_GAP = 0.45
const TRAVEL = 1.3
const LOST = 2 // packet "3" gets lost on the way
const RESENT_AT = LOST * SEND_GAP + TRAVEL / 2 + 0.7
const DELIVERED = RESENT_AT + TRAVEL
const CYCLE = DELIVERED + 2.2
const LANE_START = -3.6
const LANE_END = 3.05
const arrival = (j: number) => j * SEND_GAP + TRAVEL

const LANES = [
  { id: 'tcp', z: -0.9, name: 'TCP', caption: 'Nothing is lost, but everything waits.' },
  { id: 'udp', z: 0.9, name: 'UDP', caption: 'Nothing waits, but a frame can glitch.' },
] as const

export function createTransportScene(container: HTMLElement): Scene3D | null {
  let stage: ReturnType<typeof createStage>
  try {
    stage = createStage(container, {
      cameraHome: new THREE.Vector3(0, 4.4, 6.6),
      center: new THREE.Vector3(0, 0.2, 0.1),
      width: 70,
      sway: 0.15,
    })
  } catch {
    return null
  }
  const { scene, addLabel } = stage
  const glow = glowTexture()
  const tileGeometry = new THREE.BoxGeometry(0.26, 0.05, 0.42)

  const lanes = LANES.map((lane) => {
    // Sender: a small server; receiver: a board with five slots.
    const sender = makeServer()
    sender.group.scale.setScalar(0.55)
    sender.group.position.set(-4.3, 0, lane.z)
    scene.add(sender.group)
    addLabel('p3-lane', lane.name, new THREE.Vector3(-4.3, 1.1, lane.z))

    scene.add(part(new THREE.BoxGeometry(1.75, 0.1, 0.62), bodyMaterial(), 4.0, 0.05, lane.z))
    const tiles = Array.from({ length: 5 }, (_, j) => {
      const material = new THREE.MeshBasicMaterial({ color: COLORS.dark })
      scene.add(part(tileGeometry, material, 3.4 + j * 0.3, 0.13, lane.z))
      return material
    })
    addLabel('p3-caption', lane.caption, new THREE.Vector3(0, 0, lane.z + 0.55))

    const track = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.LineCurve3(new THREE.Vector3(LANE_START, 0.35, lane.z), new THREE.Vector3(LANE_END, 0.35, lane.z)),
        8, 0.02, 6, false,
      ),
      new THREE.MeshBasicMaterial({ color: COLORS.edge, transparent: true, opacity: 0.6 }),
    )
    scene.add(track)

    const packets = Array.from({ length: 5 }, (_, j) => {
      const packet = makePacket(scene, glow, COLORS.video, 0.12)
      const num = addLabel('p3-num', String(j + 1), packet.dot.position, new THREE.Vector3(0, 0.32, 0))
      return { ...packet, num }
    })
    return { lane, tiles, packets }
  })

  // TCP only: the copy of packet 3 that is sent again, and the "waiting" note.
  const tcpZ = LANES[0].z
  const resend = makePacket(scene, glow, COLORS.data, 0.12)
  const resendNum = addLabel('p3-num', '3', resend.dot.position, new THREE.Vector3(0, 0.32, 0))
  const waiting = addLabel('p3-waiting', 'waiting for 3…', new THREE.Vector3(4.0, 0.9, tcpZ))

  const laneX = (progress: number) => LANE_START + (LANE_END - LANE_START) * progress

  stage.setOnFrame((time) => {
    const c = time % CYCLE

    for (const { lane, tiles, packets } of lanes) {
      packets.forEach((packet, j) => {
        const sent = j * SEND_GAP
        const progress = (c - sent) / TRAVEL
        let opacity = progress >= 0 && progress <= 1 ? 1 : 0
        packet.dot.scale.setScalar(1)
        packet.dot.position.set(laneX(Math.min(1, Math.max(0, progress))), 0.35, lane.z)
        let color = COLORS.video
        if (j === LOST && progress > 0.5) {
          // Lost halfway: turns red, falls off the lane and fades.
          const fall = (progress - 0.5) * TRAVEL
          packet.dot.position.x = laneX(0.5)
          packet.dot.position.y = 0.35 - 1.6 * fall * fall
          color = COLORS.lost
          opacity = Math.max(0, 1 - fall / 0.7)
        }
        packet.set(color, opacity)
        packet.num.style.opacity = String(opacity)
      })

      tiles.forEach((tile, j) => {
        let color = COLORS.dark
        if (lane.id === 'udp') {
          if (c >= arrival(j)) color = j === LOST ? COLORS.lost : COLORS.video
        } else if (j < LOST) {
          if (c >= arrival(j)) color = COLORS.video
        } else if (c >= DELIVERED) {
          color = COLORS.video
        } else if (j > LOST && c >= arrival(j)) {
          color = COLORS.data // arrived, but held until 3 is there
        }
        tile.color.setHex(color)
      })
    }

    // TCP notices 3 is missing and sends it again; 4 and 5 wait for it.
    const resendProgress = (c - RESENT_AT) / TRAVEL
    const resendOn = resendProgress >= 0 && resendProgress <= 1
    resend.dot.position.set(laneX(Math.min(1, Math.max(0, resendProgress))), 0.35, tcpZ)
    resend.set(COLORS.data, resendOn ? 1 : 0)
    resendNum.style.opacity = resendOn ? '1' : '0'
    waiting.classList.toggle('is-visible', c >= arrival(LOST) && c < DELIVERED)
  })

  return stage.handle
}

/** Can this browser draw WebGL at all? Checked before choosing 3D over the 2D diagrams. */
export function hasWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  } catch {
    return false
  }
}
