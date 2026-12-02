import { shuffle, type Rng } from './rng'
import type { BoardLayout, Cell, LockValue, Premium } from './types'

/**
 * The grid is 12x12 but not a flat square: a 10x10 core (rows/cols 1..10) plus a few bonus "pedestals"
 * that stick out past the border, like the fruit and gems around the original board. Which outer
 * squares carry a pedestal is drawn at random for every game; the rest of the outer ring is empty space.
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
/** The locks (מנעולים) each player starts with: two 3-turn locks and one 5-turn lock. */
export const LOCK_VALUES: readonly LockValue[] = [3, 3, 5]
/** How many wool balls (כדורי צמר, the wild tiles) the bag holds in a game of two people. */
export const WOOL_BALLS = 2
/** Shown when a move would put a letter on a locked square. */
export const LOCKED_REASON = 'המשבצת נעולה במנעול'

const LAST = GRID_SIZE - 1

/** The bonuses dealt onto the board each game: few on purpose, so each one matters. */
export const BONUS_POOL: readonly Premium[] = ['GEM', 'GEM', 'TW', 'DW', 'DW', 'TL', 'DL', 'DL']

const cellId = (row: number, col: number): number => row * GRID_SIZE + col

/**
 * Builds a layout from explicit pedestal positions (used by tests and by the random generator).
 *
 * @param entries `[row, col, premium]` for every pedestal.
 */
export function createLayout(entries: Iterable<readonly [number, number, Premium]>): BoardLayout {
  const bonuses = new Map<number, Premium>()
  for (const [row, col, premium] of entries) bonuses.set(cellId(row, col), premium)
  return { bonuses }
}

/** Every outer-ring square touching the core's edge (corners excluded): where a pedestal may stand. */
function ringSlots(): Cell[] {
  const slots: Cell[] = []
  for (let i = 1; i < LAST; i++) {
    slots.push({ row: 0, col: i }, { row: LAST, col: i }, { row: i, col: 0 }, { row: i, col: LAST })
  }
  return slots
}

/**
 * Draws a fresh random board: the bonuses in BONUS_POOL go to random edge squares, never two side by side,
 * with their types shuffled too. The same seed always gives the same board.
 *
 * @param rng Source of randomness.
 */
export function randomLayout(rng: Rng): BoardLayout {
  const chosen: Cell[] = []
  for (const slot of shuffle(ringSlots(), rng)) {
    if (chosen.length === BONUS_POOL.length) break
    const touching = chosen.some((c) => Math.abs(c.row - slot.row) + Math.abs(c.col - slot.col) <= 1)
    if (!touching) chosen.push(slot)
  }
  const types = shuffle(BONUS_POOL, rng)
  return createLayout(chosen.map((c, i) => [c.row, c.col, types[i]] as const))
}

/**
 * Whether a square is one of the four central start stars. The first word must cover at least one.
 *
 * @param row Grid row.
 * @param col Grid column.
 */
export function isStart(row: number, col: number): boolean {
  return (row === CENTER || row === CENTER + 1) && (col === CENTER || col === CENTER + 1)
}

/**
 * Premium on a square, if any: the start stars, or a pedestal in this game's layout.
 *
 * @param layout The game's bonus layout.
 * @param row Grid row.
 * @param col Grid column.
 */
export function premiumAt(layout: BoardLayout, row: number, col: number): Premium | null {
  return isStart(row, col) ? 'START' : (layout.bonuses.get(cellId(row, col)) ?? null)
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
 * Whether a square is a bonus pedestal sticking out past the border in this game's layout.
 *
 * @param layout The game's bonus layout.
 * @param row Grid row.
 * @param col Grid column.
 */
export function isPedestal(layout: BoardLayout, row: number, col: number): boolean {
  return !isCore(row, col) && layout.bonuses.has(cellId(row, col))
}

/**
 * Whether a tile may ever sit on this square: the core or one of this game's pedestals.
 * The rest of the outer ring is empty space.
 *
 * @param layout The game's bonus layout.
 * @param row Grid row.
 * @param col Grid column.
 */
export function isPlayable(layout: BoardLayout, row: number, col: number): boolean {
  return isCore(row, col) || isPedestal(layout, row, col)
}
