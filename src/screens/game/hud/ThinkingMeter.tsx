import { useEffect, useState } from 'react'

const SEGMENTS = 10

interface ThinkingMeterProps {
  /** When the bot began thinking (ms since epoch). */
  start: number
  /** How long it will think if nobody hurries it. */
  totalMs: number
  onHurry: () => void
}

/**
 * Re-renders about ten times a second while `active`, returning the current time for live countdowns.
 *
 * @param active Whether to tick.
 */
function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const timer = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(timer)
  }, [active])
  return now
}

/**
 * The bot's thinking timer: a segmented bar that empties as its time runs out, the seconds left, and a
 * button that forces it to decide now (with fewer ideas, so it plays worse).
 */
export function ThinkingMeter({ start, totalMs, onHurry }: ThinkingMeterProps) {
  const now = useNow(true)
  const left = Math.max(0, totalMs - (now - start))
  const filled = Math.ceil((left / Math.max(1, totalMs)) * SEGMENTS)
  return (
    <div className="think">
      <div className="think__bar" role="progressbar" aria-label="זמן החשיבה של חתולי" aria-valuenow={Math.ceil(left / 1000)}>
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <span key={i} className={`think__seg ${i < filled ? '' : 'think__seg--off'}`} />
        ))}
      </div>
      <div className="think__time">{Math.ceil(left / 1000)}</div>
      <button className="btn btn--ui" onClick={onHurry} title="גורם לחתולי להחליט עכשיו, עם פחות רעיונות, ולכן לשחק גרוע יותר">
        ⚡ תחליט מהר!
      </button>
    </div>
  )
}
