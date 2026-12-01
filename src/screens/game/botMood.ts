import type { GameEvent, PlayerId } from '../../engine/types'
import type { MascotMood } from '../../ui/Mascot'

/** A play worth at least this many points frightens the cat even without a bonus square. */
const BIG_PLAY_SCORE = 30

/**
 * How the cat sitting in a seat reacts to a move, or `null` when it has no opinion (it then goes back to its
 * normal face). The opponent taking the pot with a diamond makes it furious, landing on a bonus square amazes
 * it, a big play scares it and a steal makes it sad. It cheers when it steals or wins the pot itself.
 *
 * @param event The last move played.
 * @param seat The seat the cat plays.
 */
export function reactionTo(event: GameEvent | null, seat: PlayerId): MascotMood | null {
  if (event === null) return null
  if (event.player === seat) {
    return event.kind === 'steal' || event.potWon > 0 ? 'cheer' : null
  }
  if (event.potWon > 0) return 'angry'
  if (event.kind === 'steal') return 'sad'
  if (event.premiumCells.length > 0) return 'amazed'
  if (event.kind === 'play' && event.score >= BIG_PLAY_SCORE) return 'scared'
  if (event.kind === 'lock') return 'wink'
  return null
}
