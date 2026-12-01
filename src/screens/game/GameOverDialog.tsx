import { computeStats } from '../../engine/stats'
import type { GameState } from '../../engine/types'
import { Mascot, type MascotMood } from '../../ui/Mascot'
import { StatsTable } from './dialogs/StatsTable'

interface GameOverDialogProps {
  game: GameState
  onNewGame: () => void
  onMenu: () => void
}

/**
 * The end-of-game overlay: winner headline, final scores, the stats table and the next-step buttons.
 */
export function GameOverDialog({ game, onNewGame, onMenu }: GameOverDialogProps) {
  const [first, second] = game.players
  const mood: MascotMood = first.score === second.score ? 'wink' : first.score > second.score ? 'sad' : 'cheer'
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/70">
      <div className="win max-w-md text-center">
        <div className="win__title">
          <span>המשחק נגמר</span>
        </div>
        <div className="win__body flex flex-col items-center gap-4 py-6">
          <Mascot size={120} mood={mood} />
          <h2 className="font-display text-4xl text-gold">
            {first.score === second.score ? 'תיקו!' : first.score > second.score ? 'ניצחת! 🎉' : 'חתולי ניצח הפעם'}
          </h2>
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
