import type { ReactNode } from 'react'
import { DISTRIBUTION } from '../engine/tiles'
import type { PlayerStats } from '../engine/stats'
import type { BaseLetter, GameEvent } from '../engine/types'
import { SOURCE_URL } from './Credits'
import { describeEvent, LEGEND } from './Panels'
import { PixelIcon } from './PixelIcon'
import { useEscape } from './useEscape'

interface ModalProps {
  title: string
  onClose: () => void
  children: ReactNode
}

/**
 * A dialog in the game's window style. Closes on Escape, on the backdrop, or with the title's ✕.
 *
 * @param props.title Text in the title bar.
 * @param props.onClose Called when the player dismisses the dialog.
 */
function Modal({ title, onClose, children }: ModalProps) {
  useEscape(onClose)
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="win max-h-[90vh] w-full max-w-xl overflow-y-auto" onClick={(event) => event.stopPropagation()}>
        <div className="win__title">
          <span>{title}</span>
          <button className="text-xl leading-none" onClick={onClose} aria-label="סגור">
            ✕
          </button>
        </div>
        <div className="win__body">{children}</div>
      </div>
    </div>
  )
}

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

/**
 * The game-over comparison: words laid, steals, pot wins and each player's best move.
 *
 * @param props.names Display names, indexed by player id.
 * @param props.stats Per-player summary from `computeStats`.
 */
export function StatsTable({ names, stats }: { names: readonly [string, string]; stats: readonly [PlayerStats, PlayerStats] }) {
  const rows: readonly [string, (s: PlayerStats) => string][] = [
    ['מילים', (s) => String(s.words)],
    ['גניבות', (s) => String(s.steals)],
    ['קופות', (s) => (s.potsWon === 0 ? '—' : `${s.potsWon} (${s.potPoints})`)],
    ['המהלך הכי טוב', (s) => (s.best === null ? '—' : `${s.best.word} · ${s.best.score}`)],
  ]
  return (
    <table className="stats-table">
      <thead>
        <tr>
          <th />
          <th>{names[0]}</th>
          <th>{names[1]}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td>{value(stats[0])}</td>
            <td>{value(stats[1])}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

interface InfoDialogProps {
  log: readonly GameEvent[]
  onCredits: () => void
  /** Opens the full how-to-play screen. */
  onHowTo: () => void
  onClose: () => void
}

/**
 * "מקרא ויומן": what each bonus square does, how stealing works, and the full move log.
 *
 * @param props.log Every move played so far, oldest first.
 * @param props.onCredits Opens the credits dialog.
 */
export function InfoDialog({ log, onCredits, onHowTo, onClose }: InfoDialogProps) {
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
        גניבה: לחץ על מילה מחתולי שמהבהבת באדום. אותיותיה יעלו אליך. הוסף אות מהמחסן, סדר מחדש ושים בכל מקום חוקי.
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
              {describeEvent(event)}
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
          קוד המקור
        </a>
      </p>
    </Modal>
  )
}
