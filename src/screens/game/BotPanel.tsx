import type { LockValue } from '../../engine/types'
import { LockIcon } from '../../ui/LockIcon'
import { Mascot, type MascotMood } from '../../ui/Mascot'
import { PlayerPanel } from './hud/PlayerPanel'
import { ThinkingMeter } from './hud/ThinkingMeter'

interface BotPanelProps {
  score: number
  active: boolean
  mood: MascotMood
  thinking: boolean
  /** Tiles on the bot's rack (shown face down). */
  rackCount: number
  /** When the bot began thinking (ms since epoch), or null while it is not thinking. */
  thinkStart: number | null
  /** How long it will think if nobody hurries it. */
  thinkMs: number
  /** Makes the bot decide right now. */
  onHurry: () => void
  /** The locks the bot has not used yet, drawn as padlocks under its rack. */
  locksLeft: readonly LockValue[]
}

/**
 * The bot's side panel: the cat (reacting to the game), its face-down rack and its remaining locks.
 */
export function BotPanel({ score, active, mood, thinking, rackCount, locksLeft, thinkStart, thinkMs, onHurry }: BotPanelProps) {
  return (
    <PlayerPanel title="שחקן ב׳ · חתולי" score={score} active={active}>
      <Mascot crop="head" size={70} mood={mood} title="חתול הליצן, היריב שלך" />
      <div className="pp__backs" aria-label={`${rackCount} אותיות במחסן של חתולי`}>
        {Array.from({ length: rackCount }, (_, i) => (
          <div key={i} className="tile tile--back" />
        ))}
      </div>
      <p className={`pp__hint ${thinking ? 'animate-pulse' : ''}`}>{thinking ? 'חושב…' : `${rackCount} אותיות`}</p>
      {thinking && thinkStart !== null && <ThinkingMeter start={thinkStart} totalMs={thinkMs} onHurry={onHurry} />}
      <div className="pp__locks" aria-label={`${locksLeft.length} מנעולים אצל חתולי`}>
        {locksLeft.map((value, i) => (
          <LockIcon key={`${value}-${i}`} value={value} />
        ))}
      </div>
    </PlayerPanel>
  )
}
