import type { GameEvent } from '../../../engine/types'
import { SOURCE_URL } from '../../../ui/CreditsDialog'
import { GithubIcon } from '../../../ui/GithubIcon'
import { PixelIcon } from '../../../ui/PixelIcon'
import { LEGEND } from '../../../ui/premiums'
import { describeEvent } from '../describeEvent'
import { Modal } from '../../../ui/Modal'

interface InfoDialogProps {
  log: readonly GameEvent[]
  /** The two players' display names, in seat order. */
  names: readonly [string, string]
  onCredits: () => void
  /** Opens the full how-to-play screen. */
  onHowTo: () => void
  onClose: () => void
}

/**
 * "מקרא ויומן": what each bonus square does, how stealing works, and the full move log.
 *
 * @param props.log Every move played so far, oldest first.
 * @param props.names The two players' names, for the log.
 * @param props.onCredits Opens the credits dialog.
 */
export function InfoDialog({ log, names, onCredits, onHowTo, onClose }: InfoDialogProps) {
  const recent = [...log].reverse()
  return (
    <Modal title="מקרא ויומן" onClose={onClose}>
      <h3 className="mb-2 font-display text-lg text-gold">משבצות הבונוס</h3>
      <div className="grid grid-cols-1 gap-1.5 text-sm sm:grid-cols-2">
        {LEGEND.map(([kind, label]) => (
          <div key={kind} className="flex items-center gap-2">
            <PixelIcon kind={kind} className="h-6 w-6 shrink-0" />
            <span>{label}</span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm text-white/70">
        גניבה: לחץ על מילה של היריב שמהבהבת באדום. אותיותיה יעלו אליך. הוסף אות מהמחסן, סדר מחדש ושים בכל מקום חוקי.
      </p>
      <p className="mt-2 text-sm text-white/70">
        מנעול: גרור מנעול מהמחסן למשבצת ריקה. זה עולה תור, ואי אפשר להניח אות על המשבצת הנעולה עד שהספירה נגמרת.
      </p>
      <button className="btn btn--grey mt-3" onClick={onHowTo}>
        איך משחקים? (הסבר מלא עם דוגמאות)
      </button>

      <h3 className="mb-1 mt-4 font-display text-lg text-gold">יומן מהלכים</h3>
      {recent.length === 0 ? (
        <p className="text-sm text-white/60">עוד לא שוחק כלום. הנח את המילה הראשונה על אחד מכוכבי המרכז!</p>
      ) : (
        <ul className="max-h-56 overflow-y-auto">
          {recent.map((event) => (
            <li
              key={event.turnNumber}
              className={`log-item ${event.kind === 'steal' ? 'font-bold text-[#ff8a8a]' : event.player === 0 ? 'text-gold' : ''}`}
            >
              {describeEvent(event, names)}
            </li>
          ))}
        </ul>
      )}

      <p className="mt-4 text-center text-xs text-white/80">
        בהשראת "בונוס" (מטח, 1993) ·{' '}
        <button className="underline" onClick={onCredits}>
          קרדיטים ורישיונות
        </button>{' '}
        ·{' '}
        <a className="underline" href={SOURCE_URL} target="_blank" rel="noopener noreferrer">
          <GithubIcon /> קוד המקור
        </a>
      </p>
    </Modal>
  )
}
