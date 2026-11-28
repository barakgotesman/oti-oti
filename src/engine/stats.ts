import type { GameEvent, GameState } from './types'

/** What one player did over a game, for the game-over summary. */
export interface PlayerStats {
  /** Words laid (plays and steals); exchanges and passes don't count. */
  readonly words: number
  readonly steals: number
  /** Highest-scoring single move, with its main word; `null` if the player never laid a word. */
  readonly best: { readonly word: string; readonly score: number } | null
  /** How many times this player took the pot (קופה), and the total points that came from it. */
  readonly potsWon: number
  readonly potPoints: number
}

/**
 * Summarises a game from its move log. Pure: nothing is stored beyond the log itself.
 *
 * @param game The (usually finished) game.
 * @returns One entry per player, indexed by player id.
 */
export function computeStats(game: GameState): readonly [PlayerStats, PlayerStats] {
  return [statsFor(game.log, 0), statsFor(game.log, 1)]
}

/**
 * Folds one player's events into their stats.
 *
 * @param log Every move of the game, oldest first.
 * @param player Which player to summarise.
 */
function statsFor(log: readonly GameEvent[], player: 0 | 1): PlayerStats {
  let words = 0
  let steals = 0
  let potsWon = 0
  let potPoints = 0
  let best: PlayerStats['best'] = null
  for (const event of log) {
    if (event.player !== player || (event.kind !== 'play' && event.kind !== 'steal')) continue
    words++
    if (event.kind === 'steal') steals++
    if (event.potWon > 0) {
      potsWon++
      potPoints += event.potWon
    }
    if (best === null || event.score > best.score) best = { word: event.word, score: event.score }
  }
  return { words, steals, best, potsWon, potPoints }
}
