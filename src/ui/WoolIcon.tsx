import type { CSSProperties } from 'react'

interface WoolIconProps {
  className?: string
  style?: CSSProperties
}

const INK = '#111111'
const WOOL = '#e8467c'
const WOOL_LIGHT = '#ff9ec0'
const WOOL_DARK = '#9c1d4d'

/**
 * A pixel-art ball of wool (כדור צמר) drawn on a 16x16 grid with hard edges, like the lock and the bonus
 * sprites. It is the face of the wild tile in the rack and the badge on a wool ball that has been laid.
 *
 * @param props.className Extra classes, e.g. to size the badge.
 */
export function WoolIcon({ className = '', style }: WoolIconProps) {
  return (
    <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={`wool-icon ${className}`} style={style} aria-hidden="true">
      <path d="M5 1h6v1h2v2h1v8h-1v2h-2v1H5v-1H3v-2H2V4h1V2h2z" fill={INK} />
      <path d="M5 2h6v1h2v2h1v6h-1v2h-2v1H5v-1H3v-2H2V5h1V3h2z" fill={WOOL} />
      <path d="M5 3h3v1H6v1H5zM3 6h2v2H3z" fill={WOOL_LIGHT} />
      <path d="M4 5h2v1h2v1h2v1h2v1h1v1h-2v1H9v-1H7V9H5V8H4z" fill={WOOL_DARK} opacity="0.55" />
      <path d="M6 12h4v1H6zM11 4h2v2h-1V5h-1z" fill={WOOL_DARK} />
      <path d="M13 12h2v1h1v1h-3z" fill={WOOL} stroke={INK} strokeWidth="0.6" />
    </svg>
  )
}
