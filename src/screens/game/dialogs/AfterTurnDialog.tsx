import type { GameEvent } from '../../../engine/types'
import { HUMAN } from '../../../store/gameStore'
import { Mascot } from '../../../ui/Mascot'
import { PlayerAvatar } from '../../../ui/PlayerAvatar'
import { summarizeTurn } from '../afterTurn'

interface AfterTurnDialogProps {
  /** The move that was just played. */
  event: GameEvent
  /** Closes the popup ("המשך"). */
  onContinue: () => void
}

/**
 * The popup after every turn, like the original game's: it sits on the side of whoever just moved (the
 * cat on the left, the player on the right), says what they did and how many points it earned, and has
 * the mover's character beside the text. It never blocks play: it closes with "המשך" or by itself.
 */
export function AfterTurnDialog({ event, onContinue }: AfterTurnDialogProps) {
  const turn = summarizeTurn(event)
  const mine = event.player === HUMAN
  return (
    <aside className={`after win ${mine ? 'after--human' : 'after--bot'}`} role="status" aria-live="polite">
      <div className="win__title">
        <span>{turn.title}</span>
        <button className="text-xl leading-none" onClick={onContinue} aria-label="סגור">
          ✕
        </button>
      </div>
      <div className="win__body after__body">
        <div className="after__art">
          {mine ? (
            <PlayerAvatar mood={turn.mood} size={92} title="אתה" />
          ) : (
            <Mascot crop="head" size={92} mood={turn.mood} title="חתולי" />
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
