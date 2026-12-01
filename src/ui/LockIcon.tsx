import type { CSSProperties } from 'react'

interface LockIconProps {
  /** The number of turns the lock holds; printed on its body. */
  value: number
  className?: string
  /** Inline style, used to pass a measured `--tile` size to the floating drag copy. */
  style?: CSSProperties
}

/**
 * A padlock drawn as SVG with its turn count on the body. Used for the locks in the player's hand, the
 * locks sitting on the board, the drag overlay and the guide. It scales with `--tile`/`--cell`.
 */
export function LockIcon({ value, className = '', style }: LockIconProps) {
  return (
    <svg viewBox="0 0 48 48" className={`lock-icon ${className}`} style={style} role="img" aria-label={`מנעול ל־${value} תורות`}>
      <path d="M14 22 V15 a10 10 0 0 1 20 0 V22" fill="none" stroke="#202020" strokeWidth="8" strokeLinecap="round" />
      <path d="M14 22 V15 a10 10 0 0 1 20 0 V22" fill="none" stroke="#c9d1db" strokeWidth="4.5" strokeLinecap="round" />
      <rect x="5" y="21" width="38" height="25" rx="5" fill="#ffd23f" stroke="#202020" strokeWidth="3" />
      <path d="M9 25 H39" stroke="#fff3b0" strokeWidth="2" strokeLinecap="round" />
      <text
        x="24"
        y="41"
        textAnchor="middle"
        fontSize="21"
        fontWeight="700"
        fontFamily="var(--font-display), sans-serif"
        fill="#202020"
      >
        {value}
      </text>
    </svg>
  )
}
