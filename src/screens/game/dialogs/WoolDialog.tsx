import { BASE_LETTERS, type BaseLetter } from '../../../engine/types'
import { Modal } from '../../../ui/Modal'
import { WoolIcon } from '../../../ui/WoolIcon'

interface WoolDialogProps {
  /** Called with the letter the player picked for the wool ball. */
  onChoose: (letter: BaseLetter) => void
  /** Called when the player backs out; the ball goes back to the rack. */
  onCancel: () => void
}

/**
 * The picker that opens when a wool ball (כדור צמר) is put on a square: every letter as a tile button.
 *
 * @param props.onChoose Receives the chosen letter.
 * @param props.onCancel Dismisses the dialog without placing the ball.
 */
export function WoolDialog({ onChoose, onCancel }: WoolDialogProps) {
  return (
    <Modal title="כדור צמר" onClose={onCancel}>
      <p className="mb-3 flex items-center gap-2 text-sm text-white/80">
        <WoolIcon style={{ width: 28, height: 28 }} />
        לאיזו אות הכדור מתגלגל? הוא שווה 0 נקודות.
      </p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(52px,1fr))] gap-2" style={{ ['--tile' as string]: '48px' }}>
        {BASE_LETTERS.map((letter) => (
          <button key={letter} className="tile tile--draggable" onClick={() => onChoose(letter)}>
            {letter}
          </button>
        ))}
      </div>
    </Modal>
  )
}
