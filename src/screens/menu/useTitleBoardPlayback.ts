import { useEffect, useState } from 'react'
import { ART_MOVES } from './titleBoardArt'

/** A player "thinks", then the whole word lands at once, like a real move. */
const MOVE_MS = 1500
/** How long the finished board is admired before it is wiped and replayed. */
const HOLD_MS = 4200
/** Empty board before the next demo game starts. */
const RESET_MS = 900

/**
 * Plays the title-screen board like a game being played: one word per move lands on the board at once (the
 * way a real move does), then the finished board holds for a while and starts over. With reduced motion the
 * board simply shows the finished crossword.
 *
 * @returns How many moves of {@link ART_MOVES} have been played so far.
 */
export function useTitleBoardPlayback(): number {
  const total = ART_MOVES.length
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [played, setPlayed] = useState(reduced ? total : 0)

  useEffect(() => {
    if (reduced) return
    const delay = played >= total ? HOLD_MS : played === 0 ? RESET_MS : MOVE_MS
    const timer = window.setTimeout(() => setPlayed(played >= total ? 0 : played + 1), delay)
    return () => window.clearTimeout(timer)
  }, [played, total, reduced])

  return played
}
