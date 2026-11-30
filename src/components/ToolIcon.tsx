import { siDavinciresolve, siObsstudio, siVegas, siXsplit } from 'simple-icons'

/*
 * Official brand marks from Simple Icons (CC0), drawn in one colour so they
 * sit calmly on the dark page. Tools without an icon there show text only.
 */
const ICONS: Record<string, { path: string; title: string }> = {
  XSplit: siXsplit,
  'OBS Studio': siObsstudio,
  'DaVinci Resolve': siDavinciresolve,
  'Sony Vegas': siVegas,
}

export default function ToolIcon({ name }: { name: string }) {
  const icon = ICONS[name]
  return icon ? (
    <svg className="tool-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={icon.path} />
    </svg>
  ) : null
}
