
import { Dictionary } from '@/dictionary'
import { createLayout } from '@/engine/constants'
import { mulberry32 } from '@/engine/rng'
import { createGame } from '@/engine/rules'
import type { BaseLetter, Board, Direction, GameState, Placement, PlayerId, Tile } from '@/engine/types'

/**
 * Shared fixtures for the test suite: a tiny dictionary, a fixed board layout (so scoring tests don't
 * depend on the random one) and builders for boards, tiles and game states.
 */
export const dict = new Dictionary(['שלום', 'מלך', 'אב', 'דג', 'דגל', 'ספר', 'בית', 'לב', 'לא', 'אל', 'גל', 'דל'])

/** A fixed layout so scoring tests don't depend on the random board. */
export const LAYOUT = createLayout([
  [0, 5, 'TW'],
  [0, 8, 'GEM'],
  [5, 11, 'TL'],
  [11, 3, 'DL'],
  [3, 0, 'DW'],
])

let nextId = 1000
/** A tile with a fresh unique id (a base-form letter; final forms are display-only). */
export const tile = (letter: string, points = 1): Tile => ({ id: nextId++, letter: letter as BaseLetter, points })
/** One tile per letter of the string, in order. */
export const tiles = (letters: string): Tile[] => Array.from(letters, (l) => tile(l))

/** Lay a word on a board, as if `owner` had played it. */
export function put(board: Board, row: number, col: number, dir: Direction, letters: string, owner: PlayerId): { board: Board; tiles: Tile[] } {
  const next = board.map((r) => [...r])
  const laid = tiles(letters)
  laid.forEach((t, i) => {
    const r = dir === 'down' ? row + i : row
    const c = dir === 'across' ? col + i : col
    next[r][c] = { tile: t, owner }
  })
  return { board: next, tiles: laid }
}

/**
 * A game state on the fixed `LAYOUT` with the given board: player 0 (to move) holds `myRack`, the opponent
 * holds `theirRack` (default אבגדהוז), and the pot defaults to 0.
 */
export function stateWith(board: Board, myRack: string, opts: { pot?: number; theirRack?: string } = {}): GameState {
  const base = createGame(mulberry32(7))
  return {
    ...base,
    board,
    layout: LAYOUT,
    pot: opts.pot ?? 0,
    players: [
      { ...base.players[0], rack: tiles(myRack) },
      { ...base.players[1], rack: tiles(opts.theirRack ?? 'אבגדהוז') },
    ],
  }
}

/** Shorthand for a placement of a tile on a square. */
export const at = (row: number, col: number, t: Tile): Placement => ({ row, col, tile: t })
