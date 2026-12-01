import { computeStats } from '../../engine/stats'
import type { GameState } from '../../engine/types'
import { humanCount, isHuman, soleHuman, type GameSetup } from '../../store/setup'
import { Mascot, type MascotMood } from '../../ui/Mascot'
import { PlayerAvatar } from '../../ui/PlayerAvatar'
import { winClass, type WinTheme } from '../../ui/winThemes'
import { StatsTable } from './dialogs/StatsTable'

interface GameOverDialogProps {
  game: GameState
  /** Who played each seat, which decides the headline and the picture. */
  setup: GameSetup
  onNewGame: () => void
  onMenu: () => void
}

/**
 * The end-of-game overlay: winner headline, final scores, the stats table and the next-step buttons. A lone
 * human is told "ניצחת!" or that the bot won; any other pairing names the winner. The picture is the cat
 * when a bot is involved and the player's avatar when two people played.
 */
export function GameOverDialog({ game, setup, onNewGame, onMenu }: GameOverDialogProps) {
  const [first, second] = game.players
  const tie = first.score === second.score
  const winner = first.score > second.score ? 0 : 1
  const sole = soleHuman(setup)

  let headline: string
  if (tie) headline = 'תיקו!'
  else if (sole !== null) headline = winner === sole ? 'ניצחת! 🎉' : `${game.players[winner].name} ניצח הפעם`
  else headline = `${game.players[winner].name} ניצח! 🎉`

  // The cat is happy when it wins and sad when it loses; two people (or two cats) just celebrate the winner.
  let mood: MascotMood = 'cheer'
  if (tie) mood = 'wink'
  else if (sole !== null) mood = winner === sole ? 'sad' : 'cheer'

  // Green when the lone human wins, red when they lose; blue (neutral) for a tie or when no one plays alone.
  const theme: WinTheme = tie || sole === null ? 'blue' : winner === sole ? 'green' : 'red'

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/70">
      <div className={winClass(theme, 'max-w-md text-center')}>
        <div className="win__title">
          <span>המשחק נגמר</span>
        </div>
        <div className="win__body flex flex-col items-center gap-4 py-6">
          {humanCount(setup) === 2 ? (
            <PlayerAvatar size={120} mood={tie ? 'happy' : 'cheer'} title={isHuman(setup, winner) ? game.players[winner].name : undefined} />
          ) : (
            <Mascot size={120} mood={mood} />
          )}
          <h2 className="font-display text-4xl text-gold">{headline}</h2>
          <p className="text-xl">
            {first.name} {first.score} · {second.name} {second.score}
          </p>
          <StatsTable names={[first.name, second.name]} stats={computeStats(game)} />
          <button className="btn btn--go" onClick={onNewGame}>
            משחק חדש
          </button>
          <button className="btn btn--grey" onClick={onMenu}>
            תפריט ראשי
          </button>
        </div>
      </div>
    </div>
  )
}
