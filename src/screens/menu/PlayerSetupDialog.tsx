import { useState, type FormEvent } from 'react'
import { DIFFICULTY_HINTS, DIFFICULTY_LABELS, type Difficulty } from '../../bot/config'
import type { PlayerId } from '../../engine/types'
import { MAX_NAME_LENGTH, seatName, type GameSetup, type PlayerSetup } from '../../store/setup'
import { Modal } from '../../ui/Modal'
import { KindToggle, type PlayerKind } from './KindToggle'

interface PlayerSetupDialogProps {
  /** What the dialog starts with (the setup used last time). */
  initial: GameSetup
  /** Called with the chosen setup when the player presses "התחל". */
  onStart: (setup: GameSetup) => void
  onClose: () => void
}

/** Everything the dialog remembers about one seat, so flipping Human/Bot and back doesn't lose what was typed. */
interface SeatDraft {
  kind: PlayerKind
  name: string
  difficulty: Difficulty
}

/**
 * Turns a saved player into the dialog's draft, filling in defaults for the part that player doesn't have.
 *
 * @param player The setup to start from.
 * @param seat Which seat it is (the first seat's default name is "אתה").
 */
function draftOf(player: PlayerSetup, seat: PlayerId): SeatDraft {
  return player.kind === 'human'
    ? { kind: 'human', name: player.name, difficulty: 'medium' }
    : { kind: 'bot', name: seat === 0 ? 'אתה' : '', difficulty: player.difficulty }
}

/** Turns a draft back into the player it describes. */
function playerOf(draft: SeatDraft): PlayerSetup {
  return draft.kind === 'human' ? { kind: 'human', name: draft.name } : { kind: 'bot', difficulty: draft.difficulty }
}

interface SeatFormProps {
  seat: PlayerId
  draft: SeatDraft
  /** Whether this form should grab the keyboard focus when the dialog opens. */
  autoFocus: boolean
  /** Called with just the fields that changed; the dialog merges them into the latest draft. */
  onChange: (patch: Partial<SeatDraft>) => void
}

/**
 * The settings of one player: a Human/Bot switch, then a name field (human) or a difficulty choice (bot).
 */
function SeatForm({ seat, draft, autoFocus, onChange }: SeatFormProps) {
  return (
    <fieldset className="setup__seat">
      <legend className="setup__legend">שחקן {seat + 1}</legend>
      <KindToggle value={draft.kind} seat={seat + 1} onChange={(kind) => onChange({ kind })} />

      {/* Both panels sit in the same grid cell and the inactive one is only hidden, so the dialog is always as tall as the taller panel and never jumps when the switch is flipped. */}
      <div className="setup__detail">
        <label className={`setup__field setup__pane ${draft.kind === 'human' ? '' : 'setup__pane--off'}`} aria-hidden={draft.kind !== 'human'}>
          <span>שם</span>
          <input
            className="setup__input"
            type="text"
            autoFocus={autoFocus}
            maxLength={MAX_NAME_LENGTH}
            placeholder={`שחקן ${seat + 1}`}
            value={draft.name}
            onChange={(event) => onChange({ name: event.target.value })}
          />
        </label>
        <div className={`setup__field setup__pane ${draft.kind === 'bot' ? '' : 'setup__pane--off'}`} aria-hidden={draft.kind !== 'bot'}>
          <span>רמת קושי</span>
          <div className="setup__levels" role="radiogroup" aria-label={`רמת קושי של שחקן ${seat + 1}`}>
            {(Object.keys(DIFFICULTY_LABELS) as Difficulty[]).map((level) => (
              <button
                key={level}
                type="button"
                role="radio"
                aria-checked={draft.difficulty === level}
                title={DIFFICULTY_HINTS[level]}
                className={`btn ${draft.difficulty === level ? 'btn--go' : 'btn--ui'}`}
                onClick={() => onChange({ difficulty: level })}
              >
                {DIFFICULTY_LABELS[level]}
              </button>
            ))}
          </div>
          <small className="setup__hint">{DIFFICULTY_HINTS[draft.difficulty]}</small>
        </div>
      </div>
    </fieldset>
  )
}

/**
 * The "new game" dialog: each of the two players is either a person (with a name) or a bot (with a
 * difficulty), so the game can be person vs bot, person vs person or even bot vs bot. Enter starts the
 * game, Esc or "ביטול" closes the dialog.
 */
export function PlayerSetupDialog({ initial, onStart, onClose }: PlayerSetupDialogProps) {
  const [drafts, setDrafts] = useState<readonly [SeatDraft, SeatDraft]>([draftOf(initial[0], 0), draftOf(initial[1], 1)])
  const setup: GameSetup = [playerOf(drafts[0]), playerOf(drafts[1])]
  // Merge into the latest drafts (not the ones this render saw), so quick successive changes never overwrite each other.
  const change = (seat: PlayerId, patch: Partial<SeatDraft>) =>
    setDrafts((prev) => (seat === 0 ? [{ ...prev[0], ...patch }, prev[1]] : [prev[0], { ...prev[1], ...patch }]))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    onStart(setup)
  }

  return (
    <Modal title="הגדרת שחקנים" onClose={onClose}>
      <form className="setup" onSubmit={submit}>
        <div className="setup__seats">
          <SeatForm seat={0} draft={drafts[0]} autoFocus={drafts[0].kind === 'human'} onChange={(patch) => change(0, patch)} />
          <SeatForm
            seat={1}
            draft={drafts[1]}
            autoFocus={drafts[0].kind !== 'human' && drafts[1].kind === 'human'}
            onChange={(patch) => change(1, patch)}
          />
        </div>
        <p className="setup__summary">
          {seatName(setup, 0)} <strong>נגד</strong> {seatName(setup, 1)}
        </p>
        <div className="setup__actions">
          <button type="submit" className="btn btn--go" autoFocus={drafts[0].kind !== 'human' && drafts[1].kind !== 'human'}>
            התחל
          </button>
          <button type="button" className="btn btn--grey" onClick={onClose}>
            ביטול
          </button>
        </div>
      </form>
    </Modal>
  )
}
