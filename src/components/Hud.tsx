import { useEffect, useState, type ReactNode } from 'react'

/**
 * A seven-segment-style LED readout (yellow on black), like the score displays in the original game.
 *
 * @param props.value Text or number to show.
 * @param props.label Small caption above the display.
 * @param props.digits Minimum width in characters; shorter values are left-padded with dim "8"s.
 */
export function Led({ value, label, digits = 3 }: { value: string | number; label?: string; digits?: number }) {
  const text = String(value)
  const pad = Math.max(0, digits - text.length)
  return (
    <div className="led-wrap">
      {label && <div className="led-label">{label}</div>}
      <div className="led" dir="ltr" aria-label={`${label ?? ''} ${text}`.trim()}>
        <span className="led__off" aria-hidden="true">
          {'8'.repeat(pad)}
        </span>
        {text}
      </div>
    </div>
  )
}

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

/**
 * The pot (קופה) as a golden gate with its amount underneath, as in the original game.
 *
 * @param props.pot Points currently in the pot.
 */
export function PotGate({ pot }: { pot: number }) {
  return (
    <div className="pot" title="הקופה: מי שמניח אות על יהלום לוקח אותה">
      <div className="pot__label">קופה</div>
      <svg viewBox="0 0 20 24" className="pot__gate" aria-hidden="true">
        <path d="M2 23V9a8 8 0 0 1 16 0v14z" fill="#e0a526" stroke="#5a3a00" strokeWidth="1.4" />
        <path d="M6 23V9.5M10 23V3M14 23V9.5" stroke="#5a3a00" strokeWidth="1.2" />
        <path d="M2 14h16" stroke="#5a3a00" strokeWidth="1.2" />
      </svg>
      <div className="pot__amount" key={pot}>
        {pot}
      </div>
    </div>
  )
}

interface TopBarProps {
  pot: number
  moves: number
  startedAt: number
  endedAt: number | null
  muted: boolean
  myTurn: boolean
  canExchange: boolean
  onToggleMuted: () => void
  onMenu: () => void
  onExchange: () => void
  onLetters: () => void
  onInfo: () => void
  onEndGame: () => void
}

/**
 * The top strip, laid out like the original: pot gate, action buttons, then the clock and move counter.
 * "סיום משחק" asks for a second click before it ends the game.
 */
export function TopBar(props: TopBarProps) {
  const [confirmEnd, setConfirmEnd] = useState(false)
  useEffect(() => {
    if (!confirmEnd) return
    const timer = setTimeout(() => setConfirmEnd(false), 3000)
    return () => clearTimeout(timer)
  }, [confirmEnd])

  return (
    <header className="topbar">
      <PotGate pot={props.pot} />

      <nav className="topbar__buttons" aria-label="פעולות משחק">
        <button className="btn btn--ui" onClick={props.onMenu}>
          תפריט ראשי
        </button>
        <button className="btn btn--ui" disabled={!props.myTurn || !props.canExchange} onClick={props.onExchange}>
          החלפת אותיות
        </button>
        <button className="btn btn--ui" onClick={props.onInfo}>
          מקרא ויומן
        </button>
        <button className="btn btn--ui" onClick={props.onLetters}>
          טבלת אותיות
        </button>
        <button
          className={`btn btn--ui ${confirmEnd ? 'btn--danger' : ''}`}
          onClick={() => {
            if (confirmEnd) props.onEndGame()
            else setConfirmEnd(true)
          }}
        >
          {confirmEnd ? 'בטוח? לחץ שוב' : 'סיום משחק'}
        </button>
        <button className="btn btn--ui" onClick={props.onToggleMuted} aria-pressed={props.muted} aria-label="צליל">
          {props.muted ? '🔇' : '🔊'}
        </button>
      </nav>

      <div className="topbar__leds">
        <GameClock startedAt={props.startedAt} endedAt={props.endedAt} />
        <Led value={props.moves} label="מהלכים" digits={2} />
      </div>
    </header>
  )
}

interface PlayerPanelProps {
  title: string
  score: number
  active: boolean
  /** The panel that holds the player's tiles is wider. */
  wide?: boolean
  children?: ReactNode
}

/**
 * A narrow side panel for one player: a title bar, the LED score and whatever extra content fits.
 *
 * @param props.active Highlights the panel while it is this player's turn.
 */
export function PlayerPanel({ title, score, active, wide, children }: PlayerPanelProps) {
  return (
    <section className={`pp ${active ? 'pp--active' : ''} ${wide ? 'pp--wide' : ''}`}>
      <div className="pp__title">{title}</div>
      <Led value={score} digits={4} />
      <div className="pp__body">{children}</div>
    </section>
  )
}
