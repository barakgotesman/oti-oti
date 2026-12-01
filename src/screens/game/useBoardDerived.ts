import { useMemo } from 'react'
import type { Dictionary } from '../../dictionary'
import { cellKey, stealableWords, wordCells } from '../../engine/grid'
import { previewMove } from '../../engine/preview'
import type { Board, GameState, Lock, Placement, Tile, WordRef } from '../../engine/types'
import { handTiles, visibleBoard, type Lift } from '../../store/gameStore'
import { isHuman, type GameSetup } from '../../store/setup'

/** Everything the game screen derives from the raw game state to render the board and rack. */
export interface BoardDerived {
  preview: ReturnType<typeof previewMove>
  board: Board
  /** The tiles the player currently holds (including lifted ones), before pending placements are removed. */
  hand: readonly Tile[]
  /** Hand tiles still sitting in the rack. */
  tray: readonly Tile[]
  liftedIds: ReadonlySet<number>
  myTurn: boolean
  /** Cell key -> the bot word it belongs to, for every word the player may steal right now. */
  stealable: ReadonlyMap<string, WordRef>
  /** Cell key -> the active lock on that tile. */
  locks: ReadonlyMap<string, Lock>
}

/**
 * Derives the visible board, rack, move preview, final-letter cells and stealable words from the store state.
 *
 * @param game Current game.
 * @param dict Loaded dictionary, used for the live move preview.
 * @param pending Tiles the player has placed this turn but not yet submitted.
 * @param lift The word being stolen, or null.
 * @param setup Who plays each seat; the board is live only while a person is to move.
 */
export function useBoardDerived(
  game: GameState,
  dict: Dictionary,
  pending: readonly Placement[],
  lift: Lift | null,
  setup: GameSetup,
): BoardDerived {
  const preview = useMemo(() => previewMove(game, pending, lift?.victim ?? null, dict), [game, dict, pending, lift])

  const board = visibleBoard(game, lift)
  const hand = handTiles(game, lift)
  const pendingIds = new Set(pending.map((p) => p.tile.id))
  const tray = hand.filter((t) => !pendingIds.has(t.id))
  const liftedIds = new Set(lift?.tiles.map((t) => t.id) ?? [])
  const myTurn = isHuman(setup, game.turn) && game.status === 'playing'

  const stealable = new Map<string, WordRef>()
  if (myTurn && lift === null && pending.length === 0) {
    for (const word of stealableWords(game.board, game.turn)) {
      for (const cell of wordCells(word)) stealable.set(cellKey(cell.row, cell.col), word)
    }
  }

  const locks = new Map(game.locks.map((l) => [cellKey(l.row, l.col), l]))

  return { preview, board, hand, tray, liftedIds, myTurn, stealable, locks }
}
