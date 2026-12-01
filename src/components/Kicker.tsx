import type { Ref } from 'react'

/*
 * An original, flat-drawn player in shirt number 11 (the age I started
 * building for the web). Each moving part is its own <g data-part>, rotated
 * around a joint by lib/kickerPose.ts.
 */
export default function Kicker({ ref }: { ref?: Ref<SVGSVGElement> }) {
  return (
    <svg ref={ref} className="kicker" viewBox="0 0 240 300" aria-hidden="true">
      <ellipse className="kicker-shadow" cx="100" cy="296" rx="44" ry="4" />
      <g data-part="lean">
        {/* back arm (behind the body) */}
        <g data-part="armBack">
          <rect className="kicker-skin" x="79" y="88" width="11" height="62" rx="5.5" />
          <rect className="kicker-shirt" x="78" y="86" width="13" height="18" rx="6" />
        </g>

        {/* standing leg */}
        <rect className="kicker-skin" x="84" y="182" width="13" height="56" rx="6.5" />
        <rect className="kicker-sock" x="83" y="234" width="12" height="50" rx="6" />
        <rect className="kicker-boot" x="76" y="282" width="26" height="11" rx="5" />

        {/* kicking leg: thigh turns at the hip, shin at the knee */}
        <g data-part="thigh">
          <rect className="kicker-skin" x="104" y="182" width="13" height="56" rx="6.5" />
          <g data-part="shin">
            <rect className="kicker-sock" x="104" y="234" width="12" height="50" rx="6" />
            <rect className="kicker-boot" x="102" y="282" width="26" height="11" rx="5" />
          </g>
        </g>

        {/* body */}
        <rect className="kicker-shorts" x="80" y="158" width="40" height="32" rx="8" />
        <rect className="kicker-shirt" x="78" y="76" width="44" height="96" rx="14" />
        <text className="kicker-number" x="100" y="134" textAnchor="middle">
          11
        </text>
        <rect className="kicker-skin" x="95" y="62" width="10" height="16" rx="4" />
        <ellipse className="kicker-hair" cx="86" cy="54" rx="9" ry="16" />
        <circle className="kicker-skin" cx="100" cy="46" r="19" />
        <path className="kicker-hair" d="M81 44 a19 19 0 0 1 38 -4 q-14 -8 -38 4z" />

        {/* front arm */}
        <g data-part="armFront">
          <rect className="kicker-skin" x="111" y="88" width="11" height="62" rx="5.5" />
          <rect className="kicker-shirt" x="110" y="86" width="13" height="18" rx="6" />
        </g>
      </g>
    </svg>
  )
}
