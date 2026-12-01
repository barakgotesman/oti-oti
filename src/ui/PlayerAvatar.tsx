/** How the player looks: a smile, a cheer (open mouth and a thumbs-up) or a frown. */
export type AvatarMood = 'happy' | 'cheer' | 'sad'

interface PlayerAvatarProps {
  mood?: AvatarMood
  /** Rendered height in pixels; the width follows the artwork's proportions. */
  size?: number
  className?: string
  /** Accessible name; omit for purely decorative use. */
  title?: string
}

const INK = '#2a1a08'
const SKIN = '#f6c99b'
const SKIN_DARK = '#d99a68'
const HAIR = '#5a3416'
const BLUE = '#2f6fd0'
const BLUE_DARK = '#1f4c9a'
const GOLD = '#ffc83d'
const RED = '#d82020'
const PINK = '#ff7a95'

/** The mouth for a mood, centred under the nose at (60, 70). */
function Mouth({ mood }: { mood: AvatarMood }) {
  if (mood === 'cheer') {
    return (
      <g strokeLinejoin="round">
        <path d="M49 73 Q60 92 71 73 Z" fill="#8a1c2c" stroke={INK} strokeWidth={2.2} />
        <path d="M51.5 74 H68.5 V78 H51.5 Z" fill="#fff" />
        <path d="M54 84 Q60 89 66 84 Q60 80 54 84 Z" fill={PINK} />
      </g>
    )
  }
  if (mood === 'sad') {
    return <path d="M51 80 Q60 72 69 80" fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
  }
  return <path d="M50 74 Q60 84 70 74" fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
}

/** A raised fist with the thumb up, shown when the player is cheering. */
function ThumbsUp() {
  return (
    <g stroke={INK} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round">
      <rect x={96.5} y={68} width={7} height={18} rx={3.5} fill={SKIN} />
      <rect x={91} y={82} width={20} height={17} rx={5} fill={SKIN} />
      <path d="M95 89 H107 M95 94 H107" fill="none" stroke={SKIN_DARK} strokeWidth={1.6} />
    </g>
  )
}

/**
 * The human player's portrait for the after-turn popup, the counterpart of the cat mascot: a cheerful
 * player in a blue cap with a gold band, drawn in the same flat colours and dark outline. Pure SVG with no
 * element ids, so any number can share a page.
 */
export function PlayerAvatar({ mood = 'happy', size = 100, className, title }: PlayerAvatarProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      shapeRendering="geometricPrecision"
    >
      {title && <title>{title}</title>}

      {/* shoulders, neck and collar */}
      <path d="M12 120 Q14 90 44 84 L76 84 Q106 90 108 120 Z" fill={BLUE} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      <path d="M82 90 Q104 96 108 120 L96 120 Q96 102 80 91 Z" fill={BLUE_DARK} opacity={0.5} />
      <rect x={50} y={74} width={20} height={16} fill={SKIN} stroke={INK} strokeWidth={2.2} />
      <path d="M46 85 L60 104 L74 85 Q60 94 46 85 Z" fill="#fff" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
      <circle cx={60} cy={100} r={2} fill={GOLD} stroke={INK} strokeWidth={1} />

      {/* ears, head */}
      <circle cx={33} cy={56} r={6.4} fill={SKIN} stroke={INK} strokeWidth={2.2} />
      <circle cx={87} cy={56} r={6.4} fill={SKIN} stroke={INK} strokeWidth={2.2} />
      <ellipse cx={60} cy={54} rx={27} ry={30} fill={SKIN} stroke={INK} strokeWidth={2.6} />
      <path d="M38 62 Q36 72 42 80" fill="none" stroke={SKIN_DARK} strokeWidth={2.4} strokeLinecap="round" opacity={0.7} />

      {/* side hair under the cap */}
      <path d="M33 44 Q28 56 32 68 L38 54 Z" fill={HAIR} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <path d="M87 44 Q92 56 88 68 L82 54 Z" fill={HAIR} stroke={INK} strokeWidth={2} strokeLinejoin="round" />

      {/* face */}
      <g>
        <ellipse cx={48} cy={58} rx={5.4} ry={6.4} fill="#fff" stroke={INK} strokeWidth={1.8} />
        <ellipse cx={72} cy={58} rx={5.4} ry={6.4} fill="#fff" stroke={INK} strokeWidth={1.8} />
        <ellipse cx={49} cy={59} rx={2.7} ry={3.6} fill={INK} />
        <ellipse cx={73} cy={59} rx={2.7} ry={3.6} fill={INK} />
        <circle cx={50} cy={57.4} r={1} fill="#fff" />
        <circle cx={74} cy={57.4} r={1} fill="#fff" />
        {mood === 'sad' ? (
          <path d="M41 50 L54 46 M79 50 L66 46" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
        ) : (
          <path d="M42 49 Q48 44 54 48 M66 48 Q72 44 78 49" fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
        )}
        <path d="M60 60 Q55.5 68 61 69" fill="none" stroke={SKIN_DARK} strokeWidth={2.2} strokeLinecap="round" />
        <circle cx={41} cy={69} r={4.2} fill={PINK} opacity={0.32} />
        <circle cx={79} cy={69} r={4.2} fill={PINK} opacity={0.32} />
        <Mouth mood={mood} />
      </g>

      {/* the blue cap, with a gold band and a red diamond badge */}
      <path d="M31 46 Q30 18 60 15 Q90 18 89 46 Z" fill={BLUE} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      <path d="M60 15 Q74 20 78 46 L68 46 Q68 26 60 15 Z" fill={BLUE_DARK} opacity={0.5} />
      <path d="M28 47 Q60 36 92 47 L92 52 Q60 41 28 52 Z" fill={GOLD} stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
      <path d="M60 22 L65 29 L60 36 L55 29 Z" fill={RED} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />

      {mood === 'cheer' && <ThumbsUp />}
    </svg>
  )
}
