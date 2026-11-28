import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useAudioStore, useSfx } from '../audio/sfx'
import { DIFFICULTY_HINTS, DIFFICULTY_LABELS, type Difficulty } from '../bot/config'
import { GRID_SIZE, isPedestal, isPlayable, premiumAt, randomLayout } from '../engine/constants'
import { mulberry32 } from '../engine/rng'
import { tileFor } from '../engine/tiles'
import type { Tile } from '../engine/types'
import { useGameStore } from '../store/gameStore'
import { CreditsDialog, SOURCE_URL } from './Credits'
import { Mascot } from './Mascot'
import { PixelIcon } from './PixelIcon'
import { TileView } from './Tile'

/**
 * The crossword shown on the title-screen board. Coordinates are the real board's (the core is rows and
 * columns 1..10) and every word covers or crosses one of the four centre stars, like a real opening.
 */
const ART_WORDS: ReadonlyArray<{ word: string; row: number; col: number; dir: 'across' | 'down'; tone: 'silver' | 'bot' }> = [
  { word: 'בונוס', row: 5, col: 2, dir: 'across', tone: 'silver' },
  { word: 'הבל', row: 4, col: 2, dir: 'down', tone: 'bot' },
  { word: 'אמנה', row: 3, col: 4, dir: 'down', tone: 'bot' },
  { word: 'אותי', row: 3, col: 4, dir: 'across', tone: 'silver' },
  { word: 'סוס', row: 5, col: 6, dir: 'down', tone: 'bot' },
  { word: 'סוף', row: 7, col: 6, dir: 'across', tone: 'silver' },
]

/**
 * The title-screen board art: the same board the game uses (framed 10x10 core, thick bevels, centre
 * stars, bonus pedestals poking out past the border) with a crossword on it. The pedestals come from the
 * game's own random layout generator, so the board looks a little different on every visit.
 */
function TitleBoard() {
  const layout = useMemo(() => randomLayout(mulberry32((Math.random() * 2 ** 32) >>> 0)), [])
  const crossword = useMemo(() => {
    const cells = new Map<string, { tile: Tile; tone: 'silver' | 'bot'; final: boolean }>()
    let id = 0
    for (const { word, row, col, dir, tone } of ART_WORDS) {
      Array.from(word).forEach((letter, i) => {
        const r = dir === 'down' ? row + i : row
        const c = dir === 'across' ? col + i : col
        cells.set(`${r},${c}`, { tile: tileFor(letter, id++), tone, final: false })
      })
    }
    // The last letter of a horizontal word takes its final form, as on the real board.
    for (const [key, cell] of cells) {
      const [r, c] = key.split(',').map(Number)
      if (cells.has(`${r},${c - 1}`) && !cells.has(`${r},${c + 1}`)) cell.final = true
    }
    return cells
  }, [])

  return (
    <div className="menu__art" aria-hidden="true">
      <div className="board">
        <div className="board__frame" />
        {Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => {
          const row = Math.floor(i / GRID_SIZE)
          const col = i % GRID_SIZE
          if (!isPlayable(layout, row, col)) return null
          const premium = premiumAt(layout, row, col)
          const entry = crossword.get(`${row},${col}`)
          const kind = isPedestal(layout, row, col) ? 'cell--pedestal' : premium === 'START' ? 'cell--start' : ''
          return (
            <div key={`${row},${col}`} className={`cell ${kind}`} style={{ gridRow: row + 1, gridColumn: col + 1 }}>
              {entry ? (
                <TileView tile={entry.tile} final={entry.final} tone={entry.tone} />
              ) : premium ? (
                <PixelIcon kind={premium} className="cell__icon" />
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** Seconds between one tile's jump and the next, so the letters hop in reading order. */
const JUMP_STAGGER = 0.13

/**
 * The two-row "אותי אותי" tile logo.
 *
 * @param props.animated Every tile jumps in turn, first letter to last, without a break (loading screen).
 * @param props.idle A calmer loop for the main menu: one hop wave through the letters, a rest, repeat.
 */
export function BigLogo({ animated = false, idle = false }: { animated?: boolean; idle?: boolean }) {
  const rows = [
    { word: 'אותי', tilt: -2 },
    { word: 'אותי', tilt: 2 },
  ]
  let order = 0
  return (
    <div
      className={`menu__logo relative flex flex-col gap-3 ${animated ? 'menu__logo--animated' : ''} ${idle ? 'menu__logo--idle' : ''}`}
      aria-label="אותי אותי"
      style={{ ['--tile' as string]: 'clamp(38px, min(6.4vw, 9.5vh), 84px)' }}
    >
      {/* The cat jester peeks over the corner of the logo, like the joker on the original title screen. */}
      <Mascot crop="head" mood={animated ? 'cheer' : 'happy'} className="menu__mascot" size={96} />
      {rows.map(({ word, tilt }, row) => (
        <div key={row} className="flex gap-1.5" style={{ transform: `rotate(${tilt}deg)` }}>
          {Array.from(word).map((letter) => {
            const index = order++
            return (
              <TileView
                key={index}
                tile={tileFor(letter, 100 + index)}
                className={`menu__logo-tile ${animated ? 'tile--jump' : ''} ${idle ? 'tile--hop' : ''}`}
                style={animated || idle ? { animationDelay: `${index * JUMP_STAGGER}s` } : undefined}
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

export function MainMenu() {
  const store = useGameStore()
  const navigate = useNavigate()
  const play = useSfx()
  const muted = useAudioStore((s) => s.muted)
  const toggleMuted = useAudioStore((s) => s.toggleMuted)
  const [showCredits, setShowCredits] = useState(false)
  const ready = store.dict !== null
  const inProgress = store.game !== null && store.game.status === 'playing'

  // Clicking "new game" reveals the difficulty buttons; choosing one starts the game with that level.
  const [choosing, setChoosing] = useState(false)
  const startWith = (level: Difficulty) => {
    store.setDifficulty(level)
    play('play')
    store.startGame()
    navigate('/game')
    setChoosing(false)
  }
  const dialogOpen = showCredits
  useEffect(() => {
    if (!choosing || dialogOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setChoosing(false)
      primaryRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [choosing, dialogOpen])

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
        <BigLogo idle />
        <p className="font-display text-4xl text-white [text-shadow:3px_3px_0_#000]">משחק מילים</p>
        <p className="max-w-sm text-lg text-white/90">בונים שורות, צוברים בונוס, גונבים מילים.</p>

        {store.loadError && <p className="text-bad">טעינת המילון נכשלה: {store.loadError}</p>}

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

      {/* Like the original title screen: one row of chunky red keys along the bottom of the screen. */}
      <nav className="menu__strip" aria-label="תפריט ראשי">
        {choosing && (
          <div className="menu__levels" role="group" aria-label="בחר רמת קושי כדי להתחיל">
            <p className="menu__levels-hint">בחר רמת קושי כדי להתחיל · Esc לביטול</p>
            <div className="menu__levels-row">
              {(Object.keys(DIFFICULTY_LABELS) as Difficulty[]).map((level) => (
                <button
                  key={level}
                  autoFocus={store.difficulty === level}
                  title={DIFFICULTY_HINTS[level]}
                  className={`menu__key ${store.difficulty === level ? 'menu__key--primary' : ''}`}
                  onClick={() => startWith(level)}
                >
                  {DIFFICULTY_LABELS[level]}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="menu__keys">
          {inProgress && (
            <button
              ref={primaryRef}
              className="menu__key menu__key--primary"
              onClick={() => {
                play('play')
                navigate('/game')
              }}
            >
              המשך משחק
            </button>
          )}
          {/* "New game" opens the difficulty choice above the row; picking a level starts the game. */}
          <button
            ref={inProgress ? undefined : primaryRef}
            className={`menu__key ${inProgress ? '' : 'menu__key--primary'}`}
            disabled={!ready}
            aria-expanded={choosing}
            onClick={() => {
              play('turn')
              setChoosing((open) => !open)
            }}
          >
            {!ready ? 'טוען מילון…' : 'משחק חדש'}
          </button>
          <button className="menu__key" onClick={() => navigate('/how-to-play', { state: { from: 'menu' } })}>
            איך משחקים?
          </button>
          <button className="menu__key" onClick={toggleMuted} aria-pressed={muted}>
            {muted ? '🔇 צליל כבוי' : '🔊 צליל פועל'}
          </button>
        </div>
      </nav>

      {showCredits && <CreditsDialog onClose={() => setShowCredits(false)} />}
    </main>
  )
}
