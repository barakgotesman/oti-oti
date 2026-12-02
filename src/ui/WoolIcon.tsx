import type { CSSProperties } from 'react'

interface WoolIconProps {
  className?: string
  style?: CSSProperties
}

const INK = '#2b0a3d'
const WOOL = '#ff3d9a'
const WOOL_LIGHT = '#ffa6d2'
const WOOL_DARK = '#d11a78'

/**
 * A bright pixel-art ball of wool (כדור צמר) drawn on a 16x16 grid with hard edges, like the lock and the
 * bonus sprites: a round ball wound from criss-crossing strands, with a loose end of yarn. It is the face of
 * the wild tile in the rack and the badge on a wool ball that has been laid.
 *
 * @param props.className Extra classes, e.g. to size the badge.
 * @param props.style Inline style, e.g. a fixed size inside a dialog.
 */
export function WoolIcon({ className = '', style }: WoolIconProps) {
  return (
    <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={`wool-icon ${className}`} style={style} aria-hidden="true">
      <defs>
        <clipPath id="wool-ball">
          <circle cx="7.5" cy="7.5" r="6" />
        </clipPath>
      </defs>
      <circle cx="7.5" cy="7.5" r="7" fill={INK} />
      <circle cx="7.5" cy="7.5" r="6" fill={WOOL} />
      <g clipPath="url(#wool-ball)" fill="none" strokeWidth="1">
        <path d="M-1 4Q6 1 15 6M-1 8Q7 4 15 10M-1 12Q8 8 15 14" stroke={WOOL_DARK} />
        <path d="M2 -1Q5 7 3 15M6 -1Q9 7 7 15M10 -1Q13 7 11 15" stroke={WOOL_DARK} />
        <path d="M-1 6Q6 3 15 8M-1 10Q7 6 15 12" stroke={WOOL_LIGHT} />
        <path d="M4 -1Q7 7 5 15M8 -1Q11 7 9 15" stroke={WOOL_LIGHT} />
      </g>
      <path d="M4 3h2v1H5v1H4z" fill="#ffffff" />
      <path d="M11 12h2v1h1v1h1v1h-3v-1h1v-1h-2z" fill={WOOL} stroke={INK} strokeWidth="0.5" />
    </svg>
  )
}
