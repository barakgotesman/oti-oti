import type { LockValue } from '../../engine/types'
import { LockIcon } from '../../ui/LockIcon'
import { Mascot, type MascotMood } from '../../ui/Mascot'
import { PlayerPanel } from './hud/PlayerPanel'
import { ThinkingMeter } from './hud/ThinkingMeter'

interface BotPanelProps {
  /** Title bar text, e.g. "שחקן ב׳ · חתולי". */
  title: string
  /** The bot's name, for screen readers. */
  name: string
  /** Its strength, shown next to the rack count (e.g. "בינוני"). */
  level: string
  score: number
  active: boolean
  mood: MascotMood
  /** The second cat of a bot-vs-bot game wears a different colour so the two can be told apart. */
  altColor: boolean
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
 * A bot's side panel: the cat (reacting to the game), its face-down rack, its level and its remaining locks.
 */
export function BotPanel(props: BotPanelProps) {
  const { title, name, level, score, active, mood, altColor, thinking, rackCount, locksLeft, thinkStart, thinkMs, onHurry } = props
  return (
    <PlayerPanel title={title} score={score} active={active}>
      <Mascot crop="head" size={70} mood={mood} title={`${name}, חתול הליצן`} className={altColor ? 'mascot--alt' : undefined} />
      <div className="pp__backs" aria-label={`${rackCount} אותיות במחסן של ${name}`}>
        {Array.from({ length: rackCount }, (_, i) => (
          <div key={i} className="tile tile--back" />
        ))}
      </div>
      <p className={`pp__hint ${thinking ? 'animate-pulse' : ''}`}>{thinking ? 'חושב…' : `${rackCount} אותיות · ${level}`}</p>
      {thinking && thinkStart !== null && <ThinkingMeter start={thinkStart} totalMs={thinkMs} onHurry={onHurry} />}
      <div className="pp__locks" aria-label={`${locksLeft.length} מנעולים אצל ${name}`}>
        {locksLeft.map((value, i) => (
          <LockIcon key={`${value}-${i}`} value={value} />
        ))}
      </div>
    </PlayerPanel>
  )
}
