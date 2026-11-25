import { useEffect, useRef, useState } from 'react'
import { useAudioStore, useSfx } from '../audio/sfx'
import { DIFFICULTY_HINTS, DIFFICULTY_LABELS, type Difficulty } from '../bot/config'
import { useEscape } from './useEscape'
import { normalize } from '../engine/letters'
import { DISTRIBUTION } from '../engine/tiles'
import type { BaseLetter, Premium, Tile } from '../engine/types'
import { useGameStore } from '../store/gameStore'
import { CreditsDialog, SOURCE_URL } from './Credits'
import { PixelIcon } from './PixelIcon'
import { TileView } from './Tile'

/** Tiles hold base letters; words written with a final form (like סוף) are folded first. */
const tileFor = (letter: string, id: number): Tile => {
  const base = normalize(letter) as BaseLetter
  return { id, letter: base, points: DISTRIBUTION[base].points }
}

/** Decorative crossword for the title screen, like the tilted board in the original Bonus. */
const ART_WORDS: ReadonlyArray<{ word: string; row: number; col: number; dir: 'across' | 'down'; tone: 'silver' | 'bot' }> = [
  { word: 'בונוס', row: 3, col: 2, dir: 'across', tone: 'silver' },
  { word: 'הבל', row: 2, col: 2, dir: 'down', tone: 'bot' },
  { word: 'אמנה', row: 1, col: 4, dir: 'down', tone: 'bot' },
  { word: 'אותי', row: 1, col: 4, dir: 'across', tone: 'silver' },
  { word: 'סוס', row: 3, col: 6, dir: 'down', tone: 'bot' },
  { word: 'סוף', row: 5, col: 6, dir: 'across', tone: 'silver' },
]

const ART_ICONS: ReadonlyArray<readonly [number, number, Premium]> = [
  [0, 0, 'TW'],
  [0, 9, 'TW'],
  [6, 0, 'TW'],
  [6, 9, 'TW'],
  [0, 2, 'DL'],
  [2, 7, 'TL'],
  [4, 3, 'DW'],
  [5, 1, 'GEM'],
  [1, 8, 'GEM'],
  [6, 4, 'DL'],
]

const ART_ROWS = 7
const ART_COLS = 10

function TitleBoard() {
  const cells = new Map<string, { tile: Tile; tone: 'silver' | 'bot'; final: boolean }>()
  let id = 0
  for (const { word, row, col, dir, tone } of ART_WORDS) {
    Array.from(word).forEach((letter, i) => {
      const r = dir === 'down' ? row + i : row
      const c = dir === 'across' ? col + i : col
      cells.set(`${r},${c}`, { tile: tileFor(letter, id++), tone, final: false })
    })
  }
  // Last letter of a horizontal word takes its final form, as on the real board.
  for (const [key, cell] of cells) {
    const [r, c] = key.split(',').map(Number)
    const next = cells.has(`${r},${c + 1}`)
    const prev = cells.has(`${r},${c - 1}`)
    if (prev && !next) cell.final = true
  }
  const icons = new Map(ART_ICONS.map(([r, c, kind]) => [`${r},${c}`, kind]))

  return (
    <div className="menu__board" aria-hidden="true">
      {Array.from({ length: ART_ROWS * ART_COLS }, (_, i) => {
        const key = `${Math.floor(i / ART_COLS)},${i % ART_COLS}`
        const cell = cells.get(key)
        const icon = icons.get(key)
        return (
          <div key={key} className="menu__cell">
            {cell ? (
              <TileView tile={cell.tile} final={cell.final} tone={cell.tone} />
            ) : icon ? (
              <PixelIcon kind={icon} className="menu__icon" />
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

/** Seconds between one tile's jump and the next, so the letters hop in reading order. */
const JUMP_STAGGER = 0.13

/** The two-row "אותי אותי" tile logo. When `animated`, every tile jumps in turn, first letter to last. */
export function BigLogo({ animated = false }: { animated?: boolean }) {
  const rows = [
    { word: 'אותי', tilt: -2 },
    { word: 'אותי', tilt: 2 },
  ]
  let order = 0
  return (
    <div className="flex flex-col gap-3" aria-label="אותי אותי" style={{ ['--tile' as string]: 'clamp(38px, min(6.4vw, 9.5vh), 84px)' }}>
      {rows.map(({ word, tilt }, row) => (
        <div key={row} className="flex gap-1.5" style={{ transform: `rotate(${tilt}deg)` }}>
          {Array.from(word).map((letter) => {
            const index = order++
            return (
              <TileView
                key={index}
                tile={tileFor(letter, 100 + index)}
                className={`menu__logo-tile ${animated ? 'tile--jump' : ''}`}
                style={animated ? { animationDelay: `${index * JUMP_STAGGER}s` } : undefined}
              />
            )
          })}
        </div>
      ))}
    </div>
  )
}

/** Shown while the dictionary loads (and for a moment after, so the jump sequence is seen). */
export function LoadingScreen() {
  return (
    <main className="menu">
      <div className="menu__stripe" aria-hidden="true" />
      <div className="menu__red" aria-hidden="true" />
      <div className="relative z-10 flex h-full flex-col items-center justify-center gap-8">
        <BigLogo animated />
        <p className="font-display text-2xl text-white [text-shadow:3px_3px_0_#000]" role="status">
          טוען מילון<span className="loading-dots" aria-hidden="true" />
        </p>
      </div>
    </main>
  )
}

const RULES: readonly string[] = [
  'זה לוח אחד משותף: אתה והבוט בונים עליו מילים, כמו בתשבץ. הראשון מניח מילה שעוברת דרך אחד מארבעת כוכבי המרכז.',
  'גרור אותיות מהמחסן ללוח. כל מילה חדשה חייבת להיצמד לאותיות שכבר על הלוח, וכל המילים שנוצרות חייבות להיות במילון.',
  'הלוח אינו ריבוע שטוח: סביב הגבול יש במות זהב קטנות עם פירות ויהלומים, וגם עליהן אפשר להניח אותיות (למשל להאריך מילה החוצה). המיקום שלהן מוגרל מחדש בכל משחק, כך שהלוח תמיד שונה. דובדבן אות ×2, ענבים אות ×3, תפוח מילה ×2, אבטיח מילה ×3 — רק על אותיות חדשות.',
  'יהלום = קופה! כל מהלך מוסיף לקופה, ומי שמניח אות על יהלום לוקח את כולה.',
  'גניבת מילה: לחץ על מילה של הבוט שאין אחרת חוצה אותה. אותיותיה עולות אליך, מוסיפים אות אחת לפחות מהמחסן, מסדרים מחדש (אפשר גם בסדר אחר) ומניחים בכל מקום חוקי. יש בונוס על גניבה.',
  'מניחים כל 7 האותיות במהלך אחד? בונוס ענק. המשחק נגמר כשהשקית ריקה, או אחרי ארבעה דילוגים ברצף.',
]

/**
 * "How to play" dialog. Closes on Escape, on the backdrop, or with its buttons.
 *
 * @param props.onClose Called when the player dismisses the dialog.
 */
function RulesDialog({ onClose }: { onClose: () => void }) {
  useEscape(onClose)
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="איך משחקים?"
    >
      <div className="win max-h-[90vh] max-w-xl overflow-y-auto" onClick={(event) => event.stopPropagation()}>
        <div className="win__title">
          <span>איך משחקים?</span>
          <button className="text-xl leading-none" onClick={onClose} aria-label="סגור">
            ✕
          </button>
        </div>
        <ol className="win__body flex list-decimal flex-col gap-3 ps-8 pe-4 text-base leading-relaxed">
          {RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ol>
        <div className="win__body pt-0 text-end">
          <button className="btn btn--go" onClick={onClose}>
            הבנתי
          </button>
        </div>
      </div>
    </div>
  )
}

export function MainMenu() {
  const store = useGameStore()
  const play = useSfx()
  const muted = useAudioStore((s) => s.muted)
  const toggleMuted = useAudioStore((s) => s.toggleMuted)
  const [showRules, setShowRules] = useState(false)
  const [showCredits, setShowCredits] = useState(false)
  const ready = store.dict !== null
  const inProgress = store.game !== null && store.game.status === 'playing'

  // Keyboard-first: the main action is focused, so Enter starts (or resumes) the game.
  const primaryRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (ready) primaryRef.current?.focus()
  }, [ready])

  return (
    <main className="menu">
      <div className="menu__stripe" aria-hidden="true" />
      <div className="menu__red" aria-hidden="true" />
      <TitleBoard />

      <div className="menu__scroll">
      <div className="menu__content">
        <BigLogo />
        <p className="font-display text-4xl text-white [text-shadow:3px_3px_0_#000]">משחק מילים</p>
        <p className="max-w-sm text-lg text-white/90">בונים שורות, צוברים בונוס, גונבים מילים.</p>

        {store.loadError && <p className="text-bad">טעינת המילון נכשלה: {store.loadError}</p>}

        <div className="menu__buttons">
          {inProgress && (
            <button
              ref={primaryRef}
              className="btn btn--go menu__btn"
              onClick={() => {
                play('play')
                store.resumeGame()
              }}
            >
              המשך משחק
            </button>
          )}
          <button
            ref={inProgress ? undefined : primaryRef}
            className={`btn menu__btn ${inProgress ? 'btn--grey' : 'btn--go'}`}
            disabled={!ready}
            onClick={() => {
              play('play')
              store.startGame()
            }}
          >
            {ready ? 'משחק חדש נגד הבוט' : 'טוען מילון…'}
          </button>

          <div className="menu__difficulty" role="radiogroup" aria-label="רמת קושי של הבוט">
            <span className="text-sm text-white/80">רמת הבוט:</span>
            {(Object.keys(DIFFICULTY_LABELS) as Difficulty[]).map((level) => (
              <button
                key={level}
                role="radio"
                aria-checked={store.difficulty === level}
                title={DIFFICULTY_HINTS[level]}
                className={`btn menu__pill ${store.difficulty === level ? '' : 'btn--grey'}`}
                onClick={() => store.setDifficulty(level)}
              >
                {DIFFICULTY_LABELS[level]}
              </button>
            ))}
          </div>

          <button className="btn btn--grey menu__btn" onClick={() => setShowRules(true)}>
            איך משחקים?
          </button>
          <button className="btn btn--grey menu__btn" onClick={toggleMuted} aria-pressed={muted}>
            {muted ? '🔇 צליל כבוי' : '🔊 צליל פועל'}
          </button>
        </div>

        <p className="mt-2 text-xs text-white/80">
          גרסת POC · בהשראת המשחק "בונוס" מ-1993 ·{' '}
          <button className="underline" onClick={() => setShowCredits(true)}>
            קרדיטים ורישיונות
          </button>{' '}
          ·{' '}
          <a className="underline" href={SOURCE_URL} target="_blank" rel="noopener noreferrer">
            קוד המקור
          </a>
        </p>
      </div>
      </div>

      {showRules && <RulesDialog onClose={() => setShowRules(false)} />}
      {showCredits && <CreditsDialog onClose={() => setShowCredits(false)} />}
    </main>
  )
}
