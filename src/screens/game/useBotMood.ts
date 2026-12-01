import { useEffect, useState } from 'react'
import type { GameEvent } from '../../engine/types'
import type { MascotMood } from '../../ui/Mascot'
import { reactionTo } from './botMood'

/** How long a reaction lasts before the cat settles back to its normal face. */
const REACTION_MS = 2800

/**
 * The cat's current face: thinking while it plans a move, otherwise a short-lived reaction to the last
 * move (see `reactionTo`) that fades back to happy by itself.
 *
 * @param lastEvent The last move played; each new move restarts the reaction.
 * @param thinking Whether the bot is working out its move.
 */
export function useBotMood(lastEvent: GameEvent | null, thinking: boolean): MascotMood {
  const [settled, setSettled] = useState<GameEvent | null>(null)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(lastEvent), REACTION_MS)
    return () => clearTimeout(timer)
  }, [lastEvent])

  if (thinking) return 'thinking'
  return lastEvent === settled ? 'happy' : (reactionTo(lastEvent) ?? 'happy')
}
