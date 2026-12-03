import type { CSSProperties } from 'react'

interface WoolIconProps {
  className?: string
  style?: CSSProperties
}

// Soft, related warm tones (a dusty coral ball wound with cream strands): the two shades differ in lightness, not hue,
// so nothing vibrates against the yellow tile the way saturated pink on bright blue did.
const INK = '#4a2118'
const WOOL = '#d9675a'
const STRAND = '#ffe3c4'

/** The loose end of yarn: leaves the ball at the bottom right and curls into a loop, like a toy cat's yarn. */
const TAIL = 'M10 12Q13 10.5 14.5 12.5Q15.5 14.5 12.5 15Q9.5 15.4 10.5 13.6Q11.3 12.8 12.3 13.6'

/**
 * A pixel-art ball of wool (כדור צמר) on a 16x16 grid with hard edges, like the lock and the bonus sprites:
 * a coral ball wound with rows of cream parallel strands that cross at two angles, with a loose end of yarn curling
 * out of it. It is the face of the wild tile in the rack and the badge on a wool ball that has been laid.
 *
 * @param props.className Extra classes, e.g. to size the badge.
 * @param props.style Inline style, e.g. a fixed size inside a dialog.
 */
export function WoolIcon({ className = '', style }: WoolIconProps) {
  return (
    <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={`wool-icon ${className}`} style={style} aria-hidden="true">
      <defs>
        <clipPath id="wool-ball">
          <circle cx="7" cy="7" r="6" />
        </clipPath>
        <clipPath id="wool-right">
          <path d="M8 0Q4.5 8 8.5 16H16V0z" />
        </clipPath>
      </defs>
      <path d={TAIL} fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="7" cy="7" r="7" fill={INK} />
      <circle cx="7" cy="7" r="6" fill={WOOL} />
      <g clipPath="url(#wool-ball)" fill="none" strokeWidth="0.6">
        <path d="M-2 -8.5Q7 -3.5 16 4.5 M-2 -6.8Q7 -1.8 16 6.2 M-2 -5.1Q7 -0.1 16 7.9 M-2 -3.4Q7 1.6 16 9.6 M-2 -1.7Q7 3.3 16 11.3 M-2 0.0Q7 5.0 16 13.0 M-2 1.7Q7 6.7 16 14.7 M-2 3.4Q7 8.4 16 16.4 M-2 5.1Q7 10.1 16 18.1 M-2 6.8Q7 11.8 16 19.8 M-2 8.5Q7 13.5 16 21.5 M-2 10.2Q7 15.2 16 23.2 M-2 11.9Q7 16.9 16 24.9 M-2 13.6Q7 18.6 16 26.6" stroke={STRAND} />
        <g clipPath="url(#wool-right)">
          <path d="M16 -10.2Q9 -6.2 0 3.8 M16 -6.8Q9 -2.8 0 7.2 M16 -3.4Q9 0.6 0 10.6 M16 0.0Q9 4.0 0 14.0 M16 3.4Q9 7.4 0 17.4 M16 6.8Q9 10.8 0 20.8 M16 10.2Q9 14.2 0 24.2" stroke={STRAND} />
        </g>
      </g>
      <path d={TAIL} fill="none" stroke={STRAND} strokeWidth="0.9" strokeLinecap="round" />
    </svg>
  )
}
