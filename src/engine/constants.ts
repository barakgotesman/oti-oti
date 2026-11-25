import type { Premium } from './types'

/**
 * The grid is 12x12 but not a flat square: a 10x10 core (rows/cols 1..10) plus bonus "pedestals"
 * that stick out past the border on every side, like the fruit and gems around the original board.
 * Everything else in the outer ring is not part of the board.
 */
export const GRID_SIZE = 12
/** Top-left square of the 2x2 start block in the middle of the core. */
export const CENTER = 5
export const RACK_SIZE = 7
export const MIN_WORD_LENGTH = 2
/** Points the bank adds to the pot (קופה) on every play. */
export const POT_ANTE = 3
export const STEAL_BONUS = 10
/** Bonus ("בונוס") for laying all seven rack tiles in one move. */
export const FULL_RACK_BONUS = 20
/** The game ends after this many passes/exchanges in a row. */
export const MAX_CONSECUTIVE_PASSES = 4

const LAST = GRID_SIZE - 1

/** Pedestals along the top edge (row 0); the other three sides are rotations of it. */
const TOP_PEDESTALS: ReadonlyArray<readonly [Premium, number]> = [
  ['DW', 1],
  ['DL', 3],
  ['TW', 5],
  ['GEM', 8],
  ['TL', 10],
]

const cellId = (row: number, col: number): number => row * GRID_SIZE + col

const PREMIUM_BY_CELL: ReadonlyMap<number, Premium> = (() => {
  const map = new Map<number, Premium>()
  for (const [premium, col] of TOP_PEDESTALS) {
    let [row, c] = [0, col]
    for (let turn = 0; turn < 4; turn++) {
      map.set(cellId(row, c), premium)
      ;[row, c] = [c, LAST - row] // rotate 90 degrees around the board centre
    }
  }
  for (const row of [CENTER, CENTER + 1]) {
    for (const col of [CENTER, CENTER + 1]) map.set(cellId(row, col), 'START')
  }
  return map
})()

/**
 * Premium on a square, if any. The interior is plain apart from the four start stars; every other
 * bonus lives on a pedestal outside the border.
 *
 * @param row Grid row.
 * @param col Grid column.
 */
export function premiumAt(row: number, col: number): Premium | null {
  return PREMIUM_BY_CELL.get(cellId(row, col)) ?? null
}

/**
 * Whether a square is one of the four central start stars. The first word must cover at least one.
 *
 * @param row Grid row.
 * @param col Grid column.
 */
export function isStart(row: number, col: number): boolean {
  return PREMIUM_BY_CELL.get(cellId(row, col)) === 'START'
}

/**
 * Whether a square is inside the 10x10 core (as opposed to the outer ring).
 *
 * @param row Grid row.
 * @param col Grid column.
 */
export function isCore(row: number, col: number): boolean {
  return row >= 1 && row <= LAST - 1 && col >= 1 && col <= LAST - 1
}

/**
 * Whether a square is a bonus pedestal sticking out past the border.
 *
 * @param row Grid row.
 * @param col Grid column.
 */
export function isPedestal(row: number, col: number): boolean {
  return !isCore(row, col) && PREMIUM_BY_CELL.has(cellId(row, col))
}

/**
 * Whether a tile may ever sit on this square: the core or a pedestal. The rest of the outer ring is empty space.
 *
 * @param row Grid row.
 * @param col Grid column.
 */
export function isPlayable(row: number, col: number): boolean {
  return isCore(row, col) || isPedestal(row, col)
}
