import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { prefersReducedMotion } from '../lib/reducedMotion'
import {
  createPipelineScene,
  createTransportScene,
  hasWebGL,
  type PipelineScene3D,
  type Scene3D,
} from '../lib/pipeline3d'
import ShotVideo from './ShotVideo'

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin)

/*
 * A simplified model of how live video and match data could reach a panel
 * in the browser. It is my own illustration, not any company's real setup.
 */

type Kind = 'video' | 'data' | 'frames'

interface Link {
  id: string
  d: string
  kind: Kind
  label: string
  note?: string
  /** Seconds a packet takes to cross: WebRTC is the fastest hop. */
  duration: number
  labelX: number
  labelY: number
}

const LINKS: Link[] = [
  { id: 'srt', d: 'M190 150 H520', kind: 'video', label: 'SRT', note: 'live video over UDP', duration: 1.6, labelX: 355, labelY: 150 },
  { id: 'webrtc', d: 'M680 150 H990', kind: 'video', label: 'WebRTC', note: 'sub-second, into the browser', duration: 1.1, labelX: 835, labelY: 150 },
  { id: 'frames', d: 'M600 190 C600 260 110 260 110 330', kind: 'frames', label: 'frames', duration: 1.8, labelX: 355, labelY: 260 },
  { id: 'grpc', d: 'M190 370 H520', kind: 'data', label: 'gRPC', note: 'fast, typed calls between services', duration: 1.4, labelX: 355, labelY: 370 },
  { id: 'rest', d: 'M680 370 H990', kind: 'data', label: 'REST', note: 'JSON over HTTP', duration: 1.4, labelX: 835, labelY: 370 },
]

const NODES = [
  { id: 'camera', x: 30, y: 110, title: 'Camera' },
  { id: 'server', x: 520, y: 110, title: 'Video server' },
  { id: 'analysis', x: 30, y: 330, title: 'Analysis' },
  { id: 'api', x: 520, y: 330, title: 'API' },
]

const PACKETS_PER_LINK = 3

/** The pipeline, one hop at a time. Each step lights up one link. */
const STEPS = [
  { link: 'srt', from: 'Camera', to: 'Video server', proto: 'SRT', kind: 'video',
    text: 'The camera sends live video to a server over SRT. SRT runs on UDP: it is fast, and only resends what can still arrive in time.' },
  { link: 'webrtc', from: 'Video server', to: 'Your panel', proto: 'WebRTC', kind: 'video',
    text: 'The server passes the video on to the browser over WebRTC, in under a second.' },
  { link: 'frames', from: 'Video server', to: 'Analysis', proto: 'Frames', kind: 'frames',
    text: 'At the same time, it hands single frames to an analysis service that looks at the images.' },
  { link: 'grpc', from: 'Analysis', to: 'API', proto: 'gRPC', kind: 'data',
    text: 'The analysis service sends its results to the API over gRPC: fast, typed calls between services.' },
  { link: 'rest', from: 'API', to: 'Your panel', proto: 'REST', kind: 'data',
    text: 'Your panel asks the API for the data over REST: JSON over HTTP. Video on top, data below.' },
] as const

const TRANSPORT_DESCRIPTION =
  'TCP versus UDP. Packets 1 to 5 are sent and packet 3 is lost. With TCP, packet 3 is sent again and packets 4 and 5 wait for it, so nothing is lost but everything is late. With UDP, frame 3 is skipped and the rest arrives on time.'

const PIPELINE_DESCRIPTION =
  'Video goes from the camera over SRT to a video server, then over WebRTC to the panel in the browser. The video server passes frames to an analysis service, which talks to an API over gRPC. The panel reads the API over REST.'

/* ---------- TCP vs UDP ---------- */

const COLORS = { green: '#4ade80', red: '#f87171', amber: '#fbbf24', idle: '#2c4a37' }
const LANES = [
  { id: 'tcp', y: 70, name: 'TCP', caption: 'Nothing is lost, but everything waits.' },
  { id: 'udp', y: 190, name: 'UDP', caption: 'Nothing waits, but a frame can glitch.' },
] as const
const SEND_GAP = 0.45
const TRAVEL = 1.3
const DISTANCE = 590 // from x = 110 to x = 700
const LOST = 2 // packet "3" gets lost on the way

/**
 * Both lanes send packets 1–5 and lose packet 3.
 * UDP keeps going and skips frame 3. TCP notices, sends 3 again,
 * and holds 4 and 5 until 3 arrives, so everything is late.
 */
function buildTransportTimeline(root: HTMLElement): gsap.core.Timeline {
  const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 1.5 })
  const arrival = (j: number) => j * SEND_GAP + TRAVEL

  for (const lane of LANES) {
    const packets = Array.from(root.querySelectorAll<SVGGElement>(`.tp-packet[data-lane="${lane.id}"]`))
    const slots = Array.from(root.querySelectorAll<SVGRectElement>(`.tp-slot[data-lane="${lane.id}"]`))
    const lostDot = packets[LOST].querySelector('circle')

    tl.set(packets, { x: 0, autoAlpha: 1, scale: 1, transformOrigin: '50% 50%' }, 0)
      .set(lostDot, { fill: COLORS.green }, 0)
      .set(slots, { fill: 'rgba(0,0,0,0)', stroke: COLORS.idle }, 0)

    packets.forEach((packet, j) => {
      const sent = j * SEND_GAP
      if (j === LOST) {
        tl.to(packet, { x: DISTANCE / 2, duration: TRAVEL / 2, ease: 'none' }, sent)
          .to(lostDot, { fill: COLORS.red, duration: 0.1 }, sent + TRAVEL / 2)
          .to(packet, { autoAlpha: 0, scale: 0.3, duration: 0.4 }, sent + TRAVEL / 2 + 0.1)
      } else {
        tl.to(packet, { x: DISTANCE, duration: TRAVEL, ease: 'none' }, sent).to(
          packet,
          { autoAlpha: 0, duration: 0.2 },
          sent + TRAVEL,
        )
      }
    })

    if (lane.id === 'udp') {
      slots.forEach((slot, j) => {
        if (j === LOST) tl.to(slot, { stroke: COLORS.red, duration: 0.15 }, arrival(j))
        else tl.to(slot, { fill: COLORS.green, stroke: COLORS.green, duration: 0.15 }, arrival(j))
      })
      continue
    }

    // TCP: the sender notices packet 3 is missing and sends it again.
    const resend = root.querySelector<SVGGElement>('.tp-resend')
    const waiting = root.querySelector<SVGTextElement>('.tp-waiting')
    const resentAt = LOST * SEND_GAP + TRAVEL / 2 + 0.7
    const delivered = resentAt + TRAVEL
    tl.set(resend, { x: 0, autoAlpha: 0 }, 0)
      .set(resend, { autoAlpha: 1 }, resentAt)
      .to(resend, { x: DISTANCE, duration: TRAVEL, ease: 'none' }, resentAt)
      .to(resend, { autoAlpha: 0, duration: 0.2 }, delivered)
      .set(waiting, { autoAlpha: 0 }, 0)
      .to(waiting, { autoAlpha: 1, duration: 0.2 }, arrival(LOST))
      .to(waiting, { autoAlpha: 0, duration: 0.2 }, delivered)

    slots.forEach((slot, j) => {
      if (j < LOST) {
        tl.to(slot, { fill: COLORS.green, stroke: COLORS.green, duration: 0.15 }, arrival(j))
        return
      }
      // 4 and 5 arrive on time but are held (amber) until 3 is there.
      if (j > LOST) tl.to(slot, { stroke: COLORS.amber, duration: 0.15 }, arrival(j))
      tl.to(slot, { fill: COLORS.green, stroke: COLORS.green, duration: 0.15 }, delivered)
    })
  }
  return tl
}

export default function VideoPipeline({ number }: { number: string }) {
  const sectionRef = useRef<HTMLElement>(null)
  const timelines = useRef<gsap.core.Timeline[]>([])
  const inView = useRef(false)
  const pausedRef = useRef(false)
  const [paused, setPaused] = useState(false)
  const [reducedMotion] = useState(prefersReducedMotion)
  // 3D when the browser can draw it and motion is welcome; otherwise the 2D diagram.
  const [show3d] = useState(() => !prefersReducedMotion() && hasWebGL())
  const stageRef = useRef<HTMLDivElement>(null)
  const transportRef = useRef<HTMLDivElement>(null)
  const scenesRef = useRef<Scene3D[]>([])
  const pipelineSceneRef = useRef<PipelineScene3D | null>(null)
  // -1 = the whole pipeline; 0–4 = one step lit up.
  const [step, setStep] = useState(-1)

  function goToStep(next: number) {
    setStep(next)
    pipelineSceneRef.current?.setStep(next >= 0 ? STEPS[next].link : null)
  }

  useLayoutEffect(() => {
    const section = sectionRef.current
    if (!section || reducedMotion) return

    if (show3d) {
      const pipeline = stageRef.current ? createPipelineScene(stageRef.current) : null
      const transport = transportRef.current ? createTransportScene(transportRef.current) : null
      pipelineSceneRef.current = pipeline
      scenesRef.current = [pipeline, transport].filter((scene): scene is Scene3D => scene !== null)
    }

    const ctx = gsap.context(() => {
      // 2D only: packets flow along each SVG link, a few at a time, forever.
      const flow = gsap.timeline({ paused: true })
      for (const link of show3d ? [] : LINKS) {
        const dots = section.querySelectorAll<SVGGElement>(`.packet[data-link="${link.id}"]`)
        gsap.set(dots, { autoAlpha: 0 })
        dots.forEach((dot, i) => {
          const start = (i * link.duration) / PACKETS_PER_LINK
          flow.set(dot, { autoAlpha: 1 }, start).to(
            dot,
            {
              motionPath: { path: `#path-${link.id}`, align: `#path-${link.id}`, alignOrigin: [0.5, 0.5] },
              duration: link.duration,
              ease: 'none',
              repeat: -1,
            },
            start,
          )
        })
      }
      // The re-sent packet only appears once TCP notices the loss.
      if (!show3d) gsap.set(section.querySelector('.tp-resend'), { autoAlpha: 0 })
      timelines.current = show3d ? [] : [flow, buildTransportTimeline(section)]

      // Only animate while the section is on screen (and not paused).
      ScrollTrigger.create({
        trigger: section,
        start: 'top 75%',
        end: 'bottom 25%',
        onToggle: (self) => {
          inView.current = self.isActive
          setPlaying(self.isActive && !pausedRef.current)
        },
      })
    }, section)

    // This section loads lazily: once it has its real height, the scroll
    // positions of everything below it need to be measured again.
    ScrollTrigger.refresh()

    return () => {
      ctx.revert()
      timelines.current = []
      scenesRef.current.forEach((scene) => scene.destroy())
      scenesRef.current = []
      pipelineSceneRef.current = null
    }
  }, [reducedMotion, show3d])

  function setPlaying(play: boolean) {
    timelines.current.forEach((t) => (play ? t.play() : t.pause()))
    scenesRef.current.forEach((scene) => scene.setPlaying(play))
  }

  function togglePause() {
    const next = !pausedRef.current
    pausedRef.current = next
    setPaused(next)
    setPlaying(!next && inView.current)
  }

  return (
    <section
      ref={sectionRef}
      id="pipeline"
      className={`pipeline${reducedMotion ? ' is-static' : ''}`}
      aria-labelledby="pipeline-title"
    >
      <span className="kit-number" aria-hidden="true">
        {number}
      </span>
      <div className="pipeline-inner">
        <div className="pipeline-head">
          <div>
            <p className="eyebrow">REST &amp; network models</p>
            <h2 id="pipeline-title">From Camera to Browser</h2>
          </div>
          {reducedMotion ? null : (
            <button type="button" className="pipeline-pause" aria-pressed={paused} onClick={togglePause}>
              {paused ? '▶ Play' : '❚❚ Pause'}
            </button>
          )}
        </div>

        {show3d ? (
          <div
            ref={stageRef}
            className="pipeline-3d"
            role="img"
            aria-label={`A simplified live video and data pipeline. ${PIPELINE_DESCRIPTION}`}
          />
        ) : (
          <svg className="pipeline-diagram" viewBox="0 0 1200 470" role="img" aria-labelledby="pl-title pl-desc">
            <title id="pl-title">A simplified live video and data pipeline</title>
            <desc id="pl-desc">{PIPELINE_DESCRIPTION}</desc>

            {LINKS.map((link) => (
              <g key={link.id} className={step >= 0 && STEPS[step].link !== link.id ? 'is-dim' : undefined}>
                <path id={`path-${link.id}`} d={link.d} className={`pl-link pl-link-${link.kind}`} />
                {link.kind === 'frames' ? (
                  <text x={link.labelX} y={link.labelY - 10} textAnchor="middle" className="pl-note">
                    {link.label}
                  </text>
                ) : (
                  <>
                    <text x={link.labelX} y={link.labelY - 20} textAnchor="middle" className={`pl-label pl-label-${link.kind}`}>
                      {link.label}
                    </text>
                    <text x={link.labelX} y={link.labelY + 36} textAnchor="middle" className="pl-note">
                      {link.note}
                    </text>
                  </>
                )}
              </g>
            ))}

            {NODES.map((node) => (
              <g key={node.id} className="pl-node">
                <rect x={node.x} y={node.y} width="160" height="80" rx="14" />
                <text x={node.x + 80} y={node.y + 48} textAnchor="middle">
                  {node.title}
                </text>
              </g>
            ))}

            {/* The panel in the browser: live video on top, data below. */}
            <g className="pl-node pl-panel">
              <rect x="990" y="80" width="190" height="360" rx="16" />
              <text x="1085" y="113" textAnchor="middle">
                Your panel
              </text>
              <rect className="pl-screen" x="1008" y="128" width="154" height="92" rx="6" />
              <path className="pl-play" d="M1076 158 L1100 174 L1076 190 Z" />
              <circle className="pl-live" cx="1022" cy="142" r="5" />
              <rect className="pl-bar" x="1015" y="380" width="24" height="40" rx="3" />
              <rect className="pl-bar" x="1050" y="350" width="24" height="70" rx="3" />
              <rect className="pl-bar" x="1085" y="365" width="24" height="55" rx="3" />
              <rect className="pl-bar" x="1120" y="335" width="24" height="85" rx="3" />
            </g>

            {LINKS.flatMap((link) =>
              Array.from({ length: PACKETS_PER_LINK }, (_, i) => (
                <g key={`${link.id}-${i}`} className={`packet packet-${link.kind}`} data-link={link.id}>
                  <circle r="7" />
                </g>
              )),
            )}
          </svg>
        )}

        <div className="pipeline-steps">
          <ol className="steps-list">
            {STEPS.map((s, i) => (
              <li key={s.link}>
                <button
                  type="button"
                  className={`step-button step-${s.kind}`}
                  aria-pressed={step === i}
                  onClick={() => goToStep(step === i ? -1 : i)}
                >
                  <span className="step-number">{i + 1}</span>
                  <span className="step-proto">{s.proto}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="step-detail" aria-live="polite">
            {step >= 0 ? (
              <>
                <p className="step-route">
                  Step {step + 1} of {STEPS.length} · {STEPS[step].from} → {STEPS[step].to}
                </p>
                <p className="step-text">{STEPS[step].text}</p>
              </>
            ) : (
              <>
                <p className="step-route">Five steps, from the camera to your browser</p>
                <p className="step-text">Pick a step to follow one hop at a time.</p>
              </>
            )}
          </div>
          <div className="step-nav">
            <button type="button" className="step-arrow" onClick={() => goToStep(Math.max(-1, step - 1))} disabled={step < 0}>
              ← Back
            </button>
            <button
              type="button"
              className="step-arrow"
              onClick={() => goToStep(step + 1 < STEPS.length ? step + 1 : -1)}
            >
              {step < 0 ? 'Start →' : step + 1 < STEPS.length ? 'Next →' : 'See it all'}
            </button>
          </div>
        </div>

        <ul className="pipeline-legend" aria-hidden="true">
          <li>
            <span className="legend-dot legend-video" /> video
          </li>
          <li>
            <span className="legend-dot legend-data" /> data
          </li>
        </ul>

        <h3 className="pipeline-subtitle">One Packet Gets Lost. What Happens?</h3>
        {show3d ? (
          <div
            ref={transportRef}
            className="pipeline-3d is-transport"
            role="img"
            aria-label={TRANSPORT_DESCRIPTION}
          />
        ) : (
          <svg className="transport-diagram" viewBox="0 0 900 250" role="img" aria-labelledby="tp-title tp-desc">
            <title id="tp-title">TCP versus UDP</title>
            <desc id="tp-desc">
              Packets 1 to 5 are sent and packet 3 is lost. With TCP, packet 3 is sent again and packets 4 and 5 wait for
              it, so nothing is lost but everything is late. With UDP, frame 3 is skipped and the rest arrives on time.
            </desc>
            {LANES.map((lane) => (
              <g key={lane.id}>
                <text x="10" y={lane.y + 10} className="tp-name">
                  {lane.name}
                </text>
                <line x1="110" y1={lane.y} x2="700" y2={lane.y} className="tp-track" />
                {[0, 1, 2, 3, 4].map((j) => (
                  <g key={j} className="tp-packet" data-lane={lane.id}>
                    <circle cx="110" cy={lane.y} r="13" className="tp-dot" />
                    <text x="110" y={lane.y + 5} textAnchor="middle" className="tp-num">
                      {j + 1}
                    </text>
                  </g>
                ))}
                {[0, 1, 2, 3, 4].map((j) => (
                  <rect
                    key={j}
                    className="tp-slot"
                    data-lane={lane.id}
                    x={730 + j * 32}
                    y={lane.y - 13}
                    width="26"
                    height="26"
                    rx="5"
                  />
                ))}
                <text x="110" y={lane.y + 45} className="tp-caption">
                  {lane.caption}
                </text>
              </g>
            ))}
            <g className="tp-resend">
              <circle cx="110" cy="70" r="13" className="tp-dot tp-dot-resend" />
              <text x="110" y="75" textAnchor="middle" className="tp-num">
                3
              </text>
            </g>
            <text x="808" y="40" textAnchor="middle" className="tp-waiting">
              waiting for 3…
            </text>
          </svg>
        )}

        {/* What it looks like on screen: the same football clip, delivered both ways. */}
        <div className="glitch-demo">
          <figure className="glitch-clip">
            <div className="shot">
              <ShotVideo
                src={`${import.meta.env.BASE_URL}shots/udp-glitch.mp4`}
                poster={`${import.meta.env.BASE_URL}shots/udp-glitch-poster.webp`}
                alt="Simulated UDP playback of a football match: the picture breaks into blocks for a moment, and the video keeps going on time"
                width={640}
                height={360}
              />
            </div>
            <figcaption>
              <strong className="p3-video">UDP</strong> A glitch, then it keeps going, on time.
            </figcaption>
          </figure>
          <figure className="glitch-clip">
            <div className="shot">
              <ShotVideo
                src={`${import.meta.env.BASE_URL}shots/tcp-buffer.mp4`}
                poster={`${import.meta.env.BASE_URL}shots/tcp-buffer-poster.webp`}
                alt="Simulated TCP playback of the same match: the video stops to buffer, then carries on 1.2 seconds behind live"
                width={640}
                height={360}
              />
            </div>
            <figcaption>
              <strong className="p3-data">TCP</strong> It stops, waits, and carries on late.
            </figcaption>
          </figure>
        </div>
        <p className="glitch-note">Simulated on a free football clip from Pexels.</p>

        <p className="pipeline-takeaway">
          Live video picks speed: <strong>SRT</strong> and <strong>WebRTC</strong> run over <strong>UDP</strong> and
          only resend what can still arrive in time.
        </p>
      </div>
    </section>
  )
}
