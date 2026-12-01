import { useEffect, useState } from 'react'
import { Led } from './Led'

/**
 * Elapsed game time as mm:ss, ticking once a second until the game ends.
 *
 * @param props.startedAt When the game began (ms since epoch).
 * @param props.endedAt When it ended (ms), freezing the clock; null while running.
 */
export function GameClock({ startedAt, endedAt }: { startedAt: number; endedAt: number | null }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (endedAt !== null) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [endedAt])
  const seconds = Math.max(0, Math.floor(((endedAt ?? now) - startedAt) / 1000))
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0')
  return <Led value={`${mm}:${String(seconds % 60).padStart(2, '0')}`} label="זמן" digits={5} />
}
