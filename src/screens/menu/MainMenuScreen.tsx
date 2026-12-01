import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useAudioStore, useSfx } from '../../audio/sfx'
import { DIFFICULTY_HINTS, DIFFICULTY_LABELS, type Difficulty } from '../../bot/config'
import { useGameStore } from '../../store/gameStore'
import { CreditsDialog, SOURCE_URL } from '../../ui/CreditsDialog'
import { BigLogo } from './BigLogo'
import { TitleBoard } from './TitleBoard'
import './menu.css'

/**
 * The title screen (`/`): logo, bottom strip of keys, difficulty choice and the credits dialog.
 */
export function MainMenuScreen() {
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
