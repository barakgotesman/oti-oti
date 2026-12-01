import { PlayerAvatar } from '../../ui/PlayerAvatar'

/** Who plays a seat. */
export type PlayerKind = 'human' | 'bot'

interface KindToggleProps {
  value: PlayerKind
  /** Which player this switch is for (1 or 2), used in the screen-reader label. */
  seat: number
  onChange: (kind: PlayerKind) => void
}

const INK = '#2a1a08'

/**
 * A retro computer drawn as SVG: a beveled monitor whose screen shows a little cat face (the game's bot),
 * on a stand. The counterpart of the player avatar in the human/computer switch.
 */
function ComputerIcon() {
  return (
    <svg viewBox="0 0 40 40" width={44} height={44} aria-hidden="true" shapeRendering="geometricPrecision">
      <rect x={4} y={4} width={32} height={25} rx={3} fill="#c9d1db" stroke={INK} strokeWidth={2} />
      <rect x={5.5} y={5.5} width={29} height={3} rx={1.5} fill="#ffffff" opacity={0.55} />
      <rect x={8} y={9} width={24} height={16} rx={2} fill="#0b3a63" stroke={INK} strokeWidth={1.6} />
      {/* the cat on the screen */}
      <path d="M13 16 L14.5 11 L18 14 Z M27 16 L25.5 11 L22 14 Z" fill="#f0a040" stroke={INK} strokeWidth={1} strokeLinejoin="round" />
      <ellipse cx={20} cy={18.4} rx={7.4} ry={5.4} fill="#f0a040" stroke={INK} strokeWidth={1.2} />
      <ellipse cx={17} cy={18} rx={1.6} ry={1.9} fill="#8fd14f" stroke={INK} strokeWidth={0.8} />
      <ellipse cx={23} cy={18} rx={1.6} ry={1.9} fill="#8fd14f" stroke={INK} strokeWidth={0.8} />
      <path d="M19 21 H21 L20 22.2 Z" fill="#ff7a95" stroke={INK} strokeWidth={0.6} strokeLinejoin="round" />
      <circle cx={31} cy={27} r={1.1} fill="#6be08e" stroke={INK} strokeWidth={0.7} />
      <rect x={16} y={29} width={8} height={4} fill="#8d97a6" stroke={INK} strokeWidth={1.6} />
      <rect x={10} y={33} width={20} height={3.4} rx={1.2} fill="#c9d1db" stroke={INK} strokeWidth={1.8} />
    </svg>
  )
}

/**
 * The human / computer switch of one seat in the setup dialog: a chunky two-position toggle with an SVG
 * picture for each side (the player's avatar and a retro computer) and a knob that slides to the chosen one.
 * It is a radio group, so it works with the keyboard and screen readers.
 */
export function KindToggle({ value, seat, onChange }: KindToggleProps) {
  return (
    <div className="kind-toggle" role="radiogroup" aria-label={`סוג שחקן ${seat}`} data-value={value}>
      <span className="kind-toggle__knob" aria-hidden="true" />
      <button
        type="button"
        role="radio"
        aria-checked={value === 'human'}
        className="kind-toggle__option"
        onClick={() => onChange('human')}
      >
        <PlayerAvatar size={44} mood={value === 'human' ? 'cheer' : 'happy'} />
        <span>אדם</span>
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={value === 'bot'}
        className="kind-toggle__option"
        onClick={() => onChange('bot')}
      >
        <ComputerIcon />
        <span>מחשב</span>
      </button>
    </div>
  )
}
