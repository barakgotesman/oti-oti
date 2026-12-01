import { GRID_SIZE } from './constants'
import type { Board, BoardTile, Cell, Direction, Lock, PlayerId, WordRef } from './types'

export const cellKey = (row: number, col: number): string => `${row},${col}`

export function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < GRID_SIZE && col >= 0 && col < GRID_SIZE
}

export function emptyBoard(): Board {
  return Array.from({ length: GRID_SIZE }, () => Array.from({ length: GRID_SIZE }, () => null))
}

export function isBoardEmpty(board: Board): boolean {
  return board.every((row) => row.every((cell) => cell === null))
}

export function boardTileAt(board: Board, row: number, col: number): BoardTile | null {
  return inBounds(row, col) ? board[row][col] : null
}

const step = (dir: Direction): Cell => (dir === 'across' ? { row: 0, col: 1 } : { row: 1, col: 0 })

/** The cells a word covers, in reading order. */
export function wordCells(ref: WordRef): Cell[] {
  const d = step(ref.dir)
  return Array.from({ length: ref.length }, (_, i) => ({ row: ref.row + d.row * i, col: ref.col + d.col * i }))
}

/** A copy of the board with some cells emptied. */
export function clearCells(board: Board, cells: readonly Cell[]): Board {
  const next = board.map((row) => [...row])
  for (const { row, col } of cells) next[row][col] = null
  return next
}

/**
 * Whether a lock currently sits on a square.
 *
 * @param locks The active locks.
 */
export function isLocked(locks: readonly Lock[], row: number, col: number): boolean {
  return locks.some((l) => l.row === row && l.col === col)
}

/**
 * Words that can be stolen: runs of 2+ tiles whose tiles are not crossed by another word
 * (so lifting them cannot break a neighbouring word), that contain at least one tile
 * the thief does not own.
 */
export function stealableWords(board: Board, thief: PlayerId): WordRef[] {
  const found: WordRef[] = []
  for (const dir of ['across', 'down'] as const) {
    const perp = step(dir === 'across' ? 'down' : 'across')
    for (let line = 0; line < GRID_SIZE; line++) {
      let i = 0
      while (i < GRID_SIZE) {
        const at = (k: number) => {
          const row = dir === 'across' ? line : k
          const col = dir === 'across' ? k : line
          return { row, col, tile: boardTileAt(board, row, col) }
        }
        if (at(i).tile === null) {
          i++
          continue
        }
        let end = i
        while (end + 1 < GRID_SIZE && at(end + 1).tile !== null) end++
        const length = end - i + 1
        if (length >= 2) {
          const start = at(i)
          const cells = Array.from({ length }, (_, k) => at(i + k))
          const free = cells.every(
            (c) =>
              boardTileAt(board, c.row + perp.row, c.col + perp.col) === null &&
              boardTileAt(board, c.row - perp.row, c.col - perp.col) === null,
          )
          const hasOpponentTile = cells.some((c) => c.tile !== null && c.tile.owner !== thief)
          if (free && hasOpponentTile) found.push({ row: start.row, col: start.col, dir, length })
        }
        i = end + 1
      }
    }
  }
  return found
}

/**
 * Cells whose letter should be drawn in its final form (ך ם ן ף ץ): the last letter of a
 * horizontal word, or of a vertical word that has no horizontal run through that cell.
 */
export function finalLetterCells(filled: (row: number, col: number) => boolean): Set<string> {
  const finals = new Set<string>()
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      if (!filled(row, col)) continue
      const acrossRun = filled(row, col - 1) || filled(row, col + 1)
      const endsAcross = filled(row, col - 1) && !filled(row, col + 1)
      const endsDown = filled(row - 1, col) && !filled(row + 1, col)
      if (endsAcross || (!acrossRun && endsDown)) finals.add(cellKey(row, col))
    }
  }
  return finals
}
