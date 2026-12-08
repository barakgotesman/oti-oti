import { GithubIcon } from './GithubIcon'
import { useEscape } from './useEscape'
import { winClass } from './winThemes'

interface CreditEntry {
  readonly name: string
  readonly what: string
  readonly license: string
  readonly href: string
}

/** Where the game's source code lives; the AGPL requires offering it to every player. */
export const SOURCE_URL = 'https://github.com/barakgotesman/oti-oti'

/**
 * Third-party material the game ships or builds on. Keep this list in sync with claude.md
 * ("Licenses & Credits") whenever a dependency, dataset, font or asset is added or removed.
 */
const CREDITS: readonly CreditEntry[] = [
  {
    name: 'Hspell 1.4 — נדב הראל ודן קניגסברג',
    what: 'מילון המילים בעברית (רשימת המילים נוצרה ממנו)',
    license: 'AGPL-3.0',
    href: 'http://hspell.ivrix.org.il/',
  },
  {
    name: 'FrequencyWords — Hermit Dave (מבוסס OpenSubtitles)',
    what: 'שכיחות המילים, שמחלקת אותן לרמות קושי',
    license: 'CC BY-SA 4.0',
    href: 'https://github.com/hermitdave/FrequencyWords',
  },
  {
    name: 'Tile-Clack Heist — פס הקול של המשחק',
    what: 'מוזיקת רקע שנוצרה ב-Suno במיוחד לפרויקט',
    license: 'נוצרה בתוכנית מנוי של Suno (שימוש לפי תנאי Suno)',
    href: 'https://suno.com/',
  },
]

/** Wikipedia page of the 1993 game "Bonus" that inspired this one. */
const BONUS_URL = 'https://he.wikipedia.org/wiki/%D7%91%D7%95%D7%A0%D7%95%D7%A1_(%D7%9E%D7%A9%D7%97%D7%A7_%D7%9E%D7%97%D7%A9%D7%91)'

interface CreditsDialogProps {
  onClose: () => void
}

/**
 * Modal listing everything the game is built on, with licenses and links, plus the source-code link
 * that the AGPL requires. Clicking the backdrop or the buttons closes it.
 *
 * @param props.onClose Called when the player dismisses the dialog.
 */
export function CreditsDialog({ onClose }: CreditsDialogProps) {
  useEscape(onClose)
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="קרדיטים ורישיונות"
    >
      <div className={winClass('blue', 'max-h-[90vh] max-w-2xl overflow-y-auto')} onClick={(event) => event.stopPropagation()}>
        <div className="win__title">
          <span>קרדיטים ורישיונות</span>
          <button className="text-xl leading-none" onClick={onClose} aria-label="סגור">
            ✕
          </button>
        </div>

        <div className="win__body flex flex-col gap-4 text-sm leading-relaxed">
          <p>
            <strong className="font-display text-base text-gold">אותי אותי</strong> היא מחווה למשחק המילים
            <a className="font-bold text-gold underline" href={BONUS_URL} target="_blank" rel="noopener noreferrer">
              "בונוס"
            </a>{' '}
            (מטח, 1993), עם כמה טוויסטים משלה. זהו פרויקט עצמאי, ואינו קשור ליוצרי המשחק המקורי.
          </p>

          <ul className="flex flex-col gap-3">
            {CREDITS.map((entry) => (
              <li key={entry.name} className="border-b border-dashed border-[#2a3a68] pb-3">
                <a className="font-bold text-gold underline" href={entry.href} target="_blank" rel="noopener noreferrer">
                  {entry.name}
                </a>
                <div className="text-white/80">{entry.what}</div>
                <div className="text-xs text-white/60">רישיון: {entry.license}</div>
              </li>
            ))}
          </ul>

          <p className="text-white/80">
            המילון ורשימת השכיחות משוחררים תחת רישיונות העתק-שמאל (AGPL ו-CC BY-SA), ולכן גם קוד המשחק פתוח.
            אפקטי הקול והגרפיקה הפיקסלית נוצרו במיוחד לפרויקט.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <a className="btn btn--grey" href={SOURCE_URL} target="_blank" rel="noopener noreferrer">
              <GithubIcon /> קוד המקור ב-GitHub
            </a>
            <button className="btn btn--go" onClick={onClose}>
              סגור
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
