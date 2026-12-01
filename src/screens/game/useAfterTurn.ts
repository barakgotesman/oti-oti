import { useEffect, useState } from 'react'
import type { GameEvent } from '../../engine/types'

/** How long the popup stays up before closing by itself. */
const AUTO_CLOSE_MS = 9000

/**
 * Which move the after-turn popup should show: the last one, until the player dismisses it, a newer
 * move replaces it, or the timer runs out.
 *
 * @param lastEvent The last move played, or null before the first.
 * @returns The move to show (null when there is none or it was closed) and a function that closes it.
 */
export function useAfterTurn(lastEvent: GameEvent | null): { event: GameEvent | null; dismiss: () => void } {
  const [dismissed, setDismissed] = useState<GameEvent | null>(null)
  useEffect(() => {
    if (lastEvent === null) return
    const timer = setTimeout(() => setDismissed(lastEvent), AUTO_CLOSE_MS)
    return () => clearTimeout(timer)
  }, [lastEvent])

  return {
    event: lastEvent !== null && lastEvent !== dismissed ? lastEvent : null,
    dismiss: () => setDismissed(lastEvent),
  }
}
