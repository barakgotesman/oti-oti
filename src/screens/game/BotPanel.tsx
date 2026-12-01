import type { LockValue, Tile } from '../../engine/types'
import { LockIcon } from '../../ui/LockIcon'
import { Mascot, type MascotMood } from '../../ui/Mascot'
import { TileView } from '../../ui/Tile'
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
  /** The bot's rack, shown face up just like a person's (nothing is hidden at this table). */
  rack: readonly Tile[]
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
 * A bot's side panel: the cat (reacting to the game), its rack in plain sight, its level and its remaining locks.
 */
export function BotPanel(props: BotPanelProps) {
  const { title, name, level, score, active, mood, altColor, thinking, rack, locksLeft, thinkStart, thinkMs, onHurry } = props
  return (
    <PlayerPanel title={title} score={score} active={active}>
      <Mascot crop="head" size={70} mood={mood} title={`${name}, חתול הליצן`} className={altColor ? 'mascot--alt' : undefined} />
      <div className="tray" aria-label={`האותיות של ${name}`}>
        {rack.map((tile) => (
          <TileView key={tile.id} tile={tile} />
        ))}
      </div>
      <p className={`pp__hint ${thinking ? 'animate-pulse' : ''}`}>{thinking ? 'חושב…' : `${rack.length} אותיות · ${level}`}</p>
      {thinking && thinkStart !== null && <ThinkingMeter start={thinkStart} totalMs={thinkMs} onHurry={onHurry} />}
      <div className="pp__locks" aria-label={`${locksLeft.length} מנעולים אצל ${name}`}>
        {locksLeft.map((value, i) => (
          <LockIcon key={`${value}-${i}`} value={value} />
        ))}
      </div>
    </PlayerPanel>
  )
}
