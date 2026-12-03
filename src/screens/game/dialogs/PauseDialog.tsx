import { Modal } from '../../../ui/Modal'
import { PauseScene } from './PauseScene'

/**
 * The window shown while the game is paused. The clock, the bot and every control stand still behind it;
 * closing it (button, Escape, backdrop or ✕) resumes play.
 *
 * @param props.onResume Unpauses the game.
 */
export function PauseDialog({ onResume }: { onResume: () => void }) {
  return (
    <Modal title="המשחק מושהה" onClose={onResume}>
      <div className="start">
        <div className="start__art">
          <PauseScene />
        </div>
        <h2 className="start__headline">הפסקה קטנה ☕</h2>
        <p className="start__hint">השעון והחתול מחכים לך.</p>
        <button className="btn btn--go" autoFocus onClick={onResume}>
          המשך במשחק
        </button>
      </div>
    </Modal>
  )
}
