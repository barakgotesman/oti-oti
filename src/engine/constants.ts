import type { Premium } from './types'

export const GRID_SIZE = 15
export const CENTER = 7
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

/** One octant of the board; the 8-fold symmetry fills in the rest. */
const OCTANT: ReadonlyArray<readonly [Premium, ReadonlyArray<readonly [number, number]>]> = [
  ['TW', [[0, 0], [0, 7]]],
  ['DW', [[1, 1], [3, 3], [4, 4]]],
  ['TL', [[1, 5], [5, 5]]],
  ['DL', [[0, 3], [2, 6], [3, 7], [6, 6]]],
  ['GEM', [[2, 2]]],
]

const PREMIUM_BY_CELL: ReadonlyMap<number, Premium> = (() => {
  const map = new Map<number, Premium>()
  for (const [premium, cells] of OCTANT) {
    for (const [r, c] of cells) {
      for (const [a, b] of [[r, c], [c, r]] as const) {
        for (const [x, y] of [[a, b], [LAST - a, b], [a, LAST - b], [LAST - a, LAST - b]] as const) {
          map.set(x * GRID_SIZE + y, premium)
        }
      }
    }
  }
  map.set(CENTER * GRID_SIZE + CENTER, 'START')
  return map
})()

export function premiumAt(row: number, col: number): Premium | null {
  return PREMIUM_BY_CELL.get(row * GRID_SIZE + col) ?? null
}
