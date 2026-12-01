import { DISTRIBUTION } from '../../../engine/tiles'
import type { BaseLetter } from '../../../engine/types'
import { Modal } from '../../../ui/Modal'

/**
 * "טבלת אותיות": every letter with its point value and how many copies the bag holds.
 *
 * @param props.onClose Dismisses the dialog.
 */
export function LettersDialog({ onClose }: { onClose: () => void }) {
  const letters = (Object.entries(DISTRIBUTION) as [BaseLetter, { count: number; points: number }][]).sort(
    (a, b) => a[1].points - b[1].points || a[0].localeCompare(b[0], 'he'),
  )
  return (
    <Modal title="טבלת אותיות" onClose={onClose}>
      <p className="mb-3 text-sm text-white/70">הערך של כל אות, וכמה מהן יש בשקית. אותיות סופיות (ך ם ן ף ץ) הן אותה אות.</p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2">
        {letters.map(([letter, spec]) => (
          <div key={letter} className="stat flex items-center justify-between gap-2" style={{ ['--tile' as string]: '38px' }}>
            <div className="tile">
              {letter}
              <span className="tile__points">{spec.points}</span>
            </div>
            <span className="text-sm text-white/80">×{spec.count}</span>
          </div>
        ))}
      </div>
    </Modal>
  )
}
