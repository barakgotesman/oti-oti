import type { CSSProperties } from 'react'

interface LockIconProps {
  /** The number of turns the lock holds; printed on its body. */
  value: number
  className?: string
  /** Inline style, used to pass a measured `--tile` size to the floating drag copy. */
  style?: CSSProperties
}

/** The same palette as the letter tiles: dark outline, gold face with a light top-left and dark bottom-right bevel. */
const INK = '#111111'
const GOLD = '#f5c518'
const GOLD_LIGHT = '#ffe680'
const GOLD_DARK = '#9a7400'
const STEEL = '#c9d1db'
const STEEL_LIGHT = '#ffffff'
const STEEL_DARK = '#7d7d7d'

/**
 * A chunky pixel-art padlock with its turn count on a beveled gold body, drawn on a 16x16 grid with hard
 * edges so it matches the letter tiles and the bonus sprites. Used for the locks in the player's hand,
 * on the board, in the drag overlay and in the guide; it scales with `--tile`/`--cell`.
 */
export function LockIcon({ value, className = '', style }: LockIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={`lock-icon ${className}`}
      style={style}
      role="img"
      aria-label={`מנעול ל־${value} תורות`}
    >
      {/* shackle: outline, steel with a bevel, and the hole */}
      <rect x="3" y="0" width="10" height="8" fill={INK} />
      <rect x="4" y="1" width="8" height="7" fill={STEEL} />
      <rect x="4" y="1" width="8" height="1" fill={STEEL_LIGHT} />
      <rect x="4" y="1" width="1" height="7" fill={STEEL_LIGHT} />
      <rect x="11" y="2" width="1" height="6" fill={STEEL_DARK} />
      <rect x="6" y="3" width="4" height="4" fill={INK} />
      {/* body: outline, gold face and bevel */}
      <rect x="1" y="7" width="14" height="9" fill={INK} />
      <rect x="2" y="8" width="12" height="7" fill={GOLD} />
      <rect x="2" y="8" width="12" height="1" fill={GOLD_LIGHT} />
      <rect x="2" y="8" width="1" height="7" fill={GOLD_LIGHT} />
      <rect x="2" y="14" width="12" height="1" fill={GOLD_DARK} />
      <rect x="13" y="9" width="1" height="6" fill={GOLD_DARK} />
      <text
        x="8"
        y="13.7"
        textAnchor="middle"
        fontSize="6.8"
        fontFamily="var(--font-display), sans-serif"
        fill={INK}
        shapeRendering="auto"
      >
        {value}
      </text>
    </svg>
  )
}
