import { GRID_SIZE, LOCKED_REASON, MIN_WORD_LENGTH, isPlayable, isStart, premiumAt } from './constants'
import { inBounds, isBoardEmpty, isLocked } from './grid'
import { normalize, toDisplayWord } from './letters'
import type { Board, BoardLayout, Cell, Direction, Lock, Placement, Tile, WordLookup } from './types'

export interface WordCell extends Cell {
  readonly tile: Tile
  /** Placed by this move (premium squares only count for new tiles). */
  readonly isNew: boolean
}

export interface PlacedWord {
  /** Normalized letters, in reading order. */
  readonly text: string
  readonly cells: readonly WordCell[]
  readonly score: number
}

export interface Resolution {
  /** The main word first, then any cross-words. */
  readonly words: readonly PlacedWord[]
  readonly wordsScore: number
  /** Newly covered gem squares: landing on one wins the pot. */
  readonly gems: readonly Cell[]
  readonly premiumCells: readonly Cell[]
}

export type ResolveResult =
  | { readonly ok: true; readonly resolution: Resolution }
  | { readonly ok: false; readonly reason: string }

const fail = (reason: string): ResolveResult => ({ ok: false, reason })

/**
 * Crossword rules: tiles go in one row or column without gaps, form the main word plus every
 * cross-word they touch, connect to the board (or cover the star on an empty board), and every
 * word must be in the dictionary. Pure: nothing is placed, the result describes the move.
 *
 * @param locks Active locks: no tile of the move may land on a locked square.
 */
export function resolvePlacement(
  board: Board,
  layout: BoardLayout,
  placements: readonly Placement[],
  dict: WordLookup,
  locks: readonly Lock[] = [],
): ResolveResult {
  if (placements.length === 0) return fail('הנח אותיות על הלוח')

  const placed = new Map<number, Placement>()
  for (const p of placements) {
    if (!inBounds(p.row, p.col) || !isPlayable(layout, p.row, p.col)) return fail('התא מחוץ ללוח')
    if (board[p.row][p.col] !== null) return fail('התא כבר תפוס')
    if (isLocked(locks, p.row, p.col)) return fail(LOCKED_REASON)
    const key = p.row * GRID_SIZE + p.col
    if (placed.has(key)) return fail('שתי אותיות באותו תא')
    placed.set(key, p)
  }

  const tileAt = (row: number, col: number): Tile | null => {
    if (!inBounds(row, col)) return null
    return placed.get(row * GRID_SIZE + col)?.tile ?? board[row][col]?.tile ?? null
  }
  const isNewAt = (row: number, col: number): boolean => placed.has(row * GRID_SIZE + col)

  const rows = new Set(placements.map((p) => p.row))
  const cols = new Set(placements.map((p) => p.col))
  if (rows.size > 1 && cols.size > 1) return fail('כל האותיות חייבות להיות באותה שורה או עמודה')

  const mainDir: Direction = rows.size === 1 ? 'across' : 'down'
  if (placements.length > 1) {
    const [lo, hi] =
      mainDir === 'across'
        ? [Math.min(...cols), Math.max(...cols)]
        : [Math.min(...rows), Math.max(...rows)]
    for (let k = lo; k <= hi; k++) {
      const row = mainDir === 'across' ? placements[0].row : k
      const col = mainDir === 'across' ? k : placements[0].col
      if (tileAt(row, col) === null) return fail('יש רווח בין האותיות')
    }
  }

  const runThrough = (row: number, col: number, dir: Direction): WordCell[] => {
    const dr = dir === 'down' ? 1 : 0
    const dc = dir === 'across' ? 1 : 0
    let r = row
    let c = col
    while (tileAt(r - dr, c - dc) !== null) {
      r -= dr
      c -= dc
    }
    const cells: WordCell[] = []
    for (let tile = tileAt(r, c); tile !== null; tile = tileAt(r, c)) {
      cells.push({ row: r, col: c, tile, isNew: isNewAt(r, c) })
      r += dr
      c += dc
    }
    return cells
  }

  const runs: WordCell[][] = []
  const first = placements[0]
  if (placements.length === 1) {
    for (const dir of ['across', 'down'] as const) {
      const run = runThrough(first.row, first.col, dir)
      if (run.length >= MIN_WORD_LENGTH) runs.push(run)
    }
  } else {
    runs.push(runThrough(first.row, first.col, mainDir))
    const crossDir: Direction = mainDir === 'across' ? 'down' : 'across'
    for (const p of placements) {
      const run = runThrough(p.row, p.col, crossDir)
      if (run.length >= MIN_WORD_LENGTH) runs.push(run)
    }
  }
  if (runs.length === 0) return fail('מילה חייבת להכיל לפחות שתי אותיות')

  if (isBoardEmpty(board)) {
    if (!placements.some((p) => isStart(p.row, p.col))) {
      return fail('המילה הראשונה חייבת לכסות אחד מכוכבי המרכז')
    }
  } else if (!runs.some((run) => run.some((cell) => !cell.isNew))) {
    return fail('המילה חייבת להתחבר לאותיות שעל הלוח')
  }

  const words: PlacedWord[] = []
  for (const run of runs) {
    const text = run.map((cell) => cell.tile.letter).join('')
    if (!dict.has(normalize(text))) return fail(`"${toDisplayWord(text)}" לא נמצאת במילון`)
    words.push({ text, cells: run, score: scoreRun(run, layout) })
  }

  const gems: Cell[] = []
  const premiumCells: Cell[] = []
  for (const p of placements) {
    const premium = premiumAt(layout, p.row, p.col)
    if (premium === null) continue
    premiumCells.push({ row: p.row, col: p.col })
    if (premium === 'GEM') gems.push({ row: p.row, col: p.col })
  }

  return {
    ok: true,
    resolution: { words, wordsScore: words.reduce((sum, w) => sum + w.score, 0), gems, premiumCells },
  }
}

/**
 * Scores one word: letter points with letter premiums, times the word premiums, counting only
 * tiles placed by this move. The four start stars together double a word once, not once each.
 *
 * @param run The word's cells in reading order.
 * @param layout The game's bonus layout.
 */
function scoreRun(run: readonly WordCell[], layout: BoardLayout): number {
  let letters = 0
  let multiplier = 1
  let startUsed = false
  for (const cell of run) {
    let points = cell.tile.points
    if (cell.isNew) {
      const premium = premiumAt(layout, cell.row, cell.col)
      if (premium === 'DL') points *= 2
      else if (premium === 'TL') points *= 3
      else if (premium === 'DW') multiplier *= 2
      else if (premium === 'TW') multiplier *= 3
      else if (premium === 'START' && !startUsed) {
        multiplier *= 2
        startUsed = true
      }
    }
    letters += points
  }
  return letters * multiplier
}
