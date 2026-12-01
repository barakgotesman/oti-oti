import { Mascot, type MascotMood } from '../../ui/Mascot'
import { PlayerPanel } from './hud/PlayerPanel'

interface BotPanelProps {
  score: number
  active: boolean
  mood: MascotMood
  thinking: boolean
  /** Tiles on the bot's rack (shown face down). */
  rackCount: number
  /** Tiles left in the bag. */
  bagCount: number
}

/**
 * The bot's side panel: the cat (reacting to the game), its face-down rack and the bag count.
 */
export function BotPanel({ score, active, mood, thinking, rackCount, bagCount }: BotPanelProps) {
  return (
    <PlayerPanel title="שחקן ב׳ · חתולי" score={score} active={active}>
      <Mascot crop="head" size={70} mood={mood} title="חתול הליצן, היריב שלך" />
      <div className="pp__backs" aria-label={`${rackCount} אותיות במחסן של חתולי`}>
        {Array.from({ length: rackCount }, (_, i) => (
          <div key={i} className="tile tile--back" />
        ))}
      </div>
      <p className={`pp__hint ${thinking ? 'animate-pulse' : ''}`}>{thinking ? 'חושב…' : `${rackCount} אותיות`}</p>
      <div className="pp__stat">
        <span>בשקית</span>
        <strong>{bagCount}</strong>
      </div>
    </PlayerPanel>
  )
}
