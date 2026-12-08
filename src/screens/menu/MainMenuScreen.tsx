import { useEffect, useRef, useState } from 'react'
import { VolumeSlider } from '@/ui/VolumeSlider'
import { useNavigate } from 'react-router'
import { useAudioStore, useSfx } from '../../audio/sfx'
import { useGameStore } from '../../store/gameStore'
import type { GameSetup } from '../../store/setup'
import { CreditsDialog, SOURCE_URL } from '../../ui/CreditsDialog'
import { GithubIcon } from '../../ui/GithubIcon'
import { BigLogo } from './BigLogo'
import { PlayerSetupDialog } from './PlayerSetupDialog'
import { TitleBoard } from './TitleBoard'
import './menu.css'

/**
 * The title screen (`/`): logo, bottom strip of keys, the player setup dialog and the credits dialog.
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

  // Clicking "new game" opens the player setup (who plays each seat); "התחל" starts the game with it.
  const [settingUp, setSettingUp] = useState(false)
  const startWith = (setup: GameSetup) => {
    play('play')
    store.startGame(setup)
    navigate('/game')
    setSettingUp(false)
  }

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
        <p className="max-w-md text-base text-white/80">
          קרב מילים לשניים: מסדרים אותיות לשורות, פוגעים במשבצות הבונוס וממלאים את הקופה. ומילה של היריב שמצאה חן בעיניכם? מוסיפים לה
          אותיות, מערבבים וגונבים אותה. מול חבר או מול חתול ערמומי.
        </p>

        {store.loadError && <p className="text-bad">טעינת המילון נכשלה: {store.loadError}</p>}

        <p className="mt-2 text-xs text-white/80">
          <button className="underline" onClick={() => setShowCredits(true)}>
            קרדיטים ורישיונות
          </button>{' '}
          ·{' '}
          <a className="underline" href={SOURCE_URL} target="_blank" rel="noopener noreferrer">
            <GithubIcon /> קוד המקור
          </a>
        </p>
      </div>
      </div>

      {/* Like the original title screen: one row of chunky red keys along the bottom of the screen. */}
      <nav className="menu__strip" aria-label="תפריט ראשי">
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
          {/* "New game" opens the player setup dialog. */}
          <button
            ref={inProgress ? undefined : primaryRef}
            className={`menu__key ${inProgress ? '' : 'menu__key--primary'}`}
            disabled={!ready}
            aria-haspopup="dialog"
            onClick={() => {
              play('turn')
              setSettingUp(true)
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
          <VolumeSlider />
        </div>
      </nav>

      {settingUp && <PlayerSetupDialog initial={store.setup} onStart={startWith} onClose={() => setSettingUp(false)} />}
      {showCredits && <CreditsDialog onClose={() => setShowCredits(false)} />}
    </main>
  )
}
