import { isHuman, seatName, type GameSetup } from '../../../store/setup'
import { Mascot } from '../../../ui/Mascot'
import { Modal } from '../../../ui/Modal'
import { PlayerAvatar } from '../../../ui/PlayerAvatar'
import { summarizeStart } from '../gameStart'

interface StartDialogProps {
  /** Who plays each seat. */
  setup: GameSetup
  /** Closes the announcement and lets the game begin (a bot that opens waits for this). */
  onStart: () => void
}

/**
 * The announcement in the middle of the screen when a game begins: who opens the game, with their picture,
 * and who is playing against whom. The first move (a bot's too) waits until it is dismissed.
 */
export function StartDialog({ setup, onStart }: StartDialogProps) {
  const start = summarizeStart(setup)
  const human = isHuman(setup, start.starter)
  const name = seatName(setup, start.starter)
  return (
    <Modal title="המשחק מתחיל" theme="green" onClose={onStart}>
      <div className="start">
        <div className="start__art">
          {human ? <PlayerAvatar size={120} mood="cheer" title={name} /> : <Mascot crop="head" size={120} mood="cheer" title={name} />}
        </div>
        <h2 className="start__headline">{start.headline}</h2>
        <p className="start__matchup">{start.matchup}</p>
        <p className="start__hint">{start.hint}</p>
        <button className="btn btn--go" autoFocus onClick={onStart}>
          יאללה, מתחילים!
        </button>
      </div>
    </Modal>
  )
}
