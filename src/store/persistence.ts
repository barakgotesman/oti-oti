import type { Difficulty } from '../bot/config'
import { LOCK_VALUES } from '../engine/constants'
import type { GameState, Premium } from '../engine/types'

/**
 * Bump when the saved shape changes; unknown versions are ignored instead of crashing the game.
 * Version 1 (before locks) is still read, with locks filled in.
 */
const SAVE_VERSION = 2

/** Everything needed to put a game in progress back on screen after a refresh. */
export interface SavedGame {
  readonly game: GameState
  readonly difficulty: Difficulty
  readonly startedAt: number
}

/** The JSON shape: identical to `GameState` except the layout's `Map`, which JSON can't hold. */
interface SavePayload {
  readonly v: number
  readonly difficulty: Difficulty
  readonly startedAt: number
  readonly game: Omit<GameState, 'layout'> & { readonly layout: readonly (readonly [number, Premium])[] }
}

const DIFFICULTIES_SET: ReadonlySet<string> = new Set(['easy', 'medium', 'hard'])

/**
 * Turns a game in progress into a JSON string.
 *
 * @param saved The game plus the settings that belong with it.
 * @returns A string that `deserializeGame` can read back.
 */
export function serializeGame(saved: SavedGame): string {
  const payload: SavePayload = {
    v: SAVE_VERSION,
    difficulty: saved.difficulty,
    startedAt: saved.startedAt,
    game: { ...saved.game, layout: [...saved.game.layout.bonuses.entries()] },
  }
  return JSON.stringify(payload)
}

/**
 * Reads a string produced by `serializeGame`, rejecting anything that doesn't look like a valid save
 * (corrupt JSON, another version, missing fields) so a bad save can never crash the app.
 *
 * @param json The raw stored text.
 * @returns The restored game, or `null` if the text is not a usable save.
 */
export function deserializeGame(json: string): SavedGame | null {
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch {
    return null
  }
  if (typeof data !== 'object' || data === null) return null
  const payload = data as Partial<SavePayload>
  if (payload.v !== SAVE_VERSION && payload.v !== 1) return null
  if (typeof payload.difficulty !== 'string' || !DIFFICULTIES_SET.has(payload.difficulty)) return null
  if (typeof payload.startedAt !== 'number') return null

  const game = payload.game
  if (typeof game !== 'object' || game === null) return null
  if (!Array.isArray(game.layout) || !Array.isArray(game.board) || !Array.isArray(game.bag)) return null
  if (!Array.isArray(game.players) || game.players.length !== 2 || !Array.isArray(game.log)) return null
  if (game.status !== 'playing' && game.status !== 'over') return null
  if (typeof game.pot !== 'number' || typeof game.turn !== 'number' || typeof game.turnNumber !== 'number') return null

  // Version 1 saves predate locks: give everyone a full set and start with none on the board.
  const players = game.players.map((p) => ({ ...p, locksLeft: p.locksLeft ?? [...LOCK_VALUES] }))
  return {
    difficulty: payload.difficulty,
    startedAt: payload.startedAt,
    game: {
      ...game,
      players,
      locks: game.locks ?? [],
      layout: { bonuses: new Map(game.layout) },
    } as unknown as GameState,
  }
}
