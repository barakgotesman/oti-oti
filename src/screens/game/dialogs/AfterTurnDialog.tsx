import type { GameEvent } from '../../../engine/types'
import { humanCount, isHuman, seatName, type GameSetup } from '../../../store/setup'
import { Mascot } from '../../../ui/Mascot'
import { PlayerAvatar } from '../../../ui/PlayerAvatar'
import { winClass } from '../../../ui/winThemes'
import { summarizeTurn } from '../afterTurn'

interface AfterTurnDialogProps {
  /** The move that was just played. */
  event: GameEvent
  /** Who plays each seat: decides the side, the character and the wording. */
  setup: GameSetup
  /** Closes the popup ("המשך"). */
  onContinue: () => void
}

/**
 * The popup after every turn, like the original game's: it sits on the side of whoever just moved (seat 0 on
 * the right, seat 1 on the left), says what they did and how many points it earned, and has the mover's
 * character beside the text (the cat for a bot, the player's avatar for a person). It never blocks play: it
 * closes with "המשך" or by itself.
 */
export function AfterTurnDialog({ event, setup, onContinue }: AfterTurnDialogProps) {
  const turn = summarizeTurn(event, setup)
  const seat = event.player
  const human = isHuman(setup, seat)
  const name = seatName(setup, seat)
  const secondCat = seat === 1 && humanCount(setup) === 0
  return (
    <aside
      className={winClass(turn.theme, `after ${seat === 0 ? 'after--right' : 'after--left'} ${human ? '' : 'after--cat'}`)}
      role="status"
      aria-live="polite"
    >
      <div className="win__title">
        <span>{turn.title}</span>
        <button className="text-xl leading-none" onClick={onContinue} aria-label="סגור">
          ✕
        </button>
      </div>
      <div className="win__body after__body">
        <div className="after__art">
          {human ? (
            <PlayerAvatar mood={turn.mood} size={92} title={name} />
          ) : (
            <Mascot crop="head" size={92} mood={turn.mood} title={name} className={secondCat ? 'mascot--alt' : undefined} />
          )}
        </div>
        <div className="after__text">
          <p className="after__headline">{turn.headline}</p>
          {turn.word !== null && <p className="after__word">{turn.word}</p>}
          {turn.extra !== null && <p className="after__extra">{turn.extra}</p>}
          {turn.notes.length > 0 && (
            <ul className="after__notes">
              {turn.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          )}
          {turn.points !== null && <p className="after__points">+{turn.points}</p>}
          <p className="after__verdict">{turn.verdict}</p>
        </div>
      </div>
      <div className="after__foot">
        <button className="btn btn--go" onClick={onContinue}>
          המשך
        </button>
      </div>
    </aside>
  )
}
