import { useEffect, useState } from 'react'
import { VolumeSlider } from '@/ui/VolumeSlider'
import { BagGate } from './BagGate'
import { GameClock } from './GameClock'
import { Led } from './Led'
import { PotGate } from './PotGate'

interface TopBarProps {
  pot: number
  moves: number
  /** Tiles left in the shared draw bag (בשקית). */
  bagCount: number
  startedAt: number
  endedAt: number | null
  muted: boolean
  myTurn: boolean
  canExchange: boolean
  onToggleMuted: () => void
  onMenu: () => void
  onExchange: () => void
  onPause: () => void
  /** Whether the game can be paused right now (it is under way and no announcement is up). */
  canPause: boolean
  onLetters: () => void
  onInfo: () => void
  onEndGame: () => void
}

/**
 * The top strip, laid out like the original: pot gate, action buttons, then the clock and move counter. The pot and the tile bag sit together on the right.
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
      <div className="topbar__stash">
        <PotGate pot={props.pot} />
        <BagGate count={props.bagCount} />
      </div>

      <nav className="topbar__buttons" aria-label="פעולות משחק">
        <button className="btn btn--ui" onClick={props.onMenu}>
          תפריט ראשי
        </button>
        <button className="btn btn--ui" disabled={!props.myTurn || !props.canExchange} onClick={props.onExchange}>
          החלפת אותיות
        </button>
        <button className="btn btn--ui" disabled={!props.canPause} onClick={props.onPause}>
          ⏸ השהיה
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
        <VolumeSlider />
      </nav>

      <div className="topbar__leds">
        <GameClock startedAt={props.startedAt} endedAt={props.endedAt} />
        <Led value={props.moves} label="מהלכים" digits={2} />
      </div>
    </header>
  )
}
