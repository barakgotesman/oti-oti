export const BASE_LETTERS = [
  'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט', 'י', 'כ',
  'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ', 'ק', 'ר', 'ש', 'ת',
] as const

/** Tiles always hold the base form of a letter; final forms (ך ם ן ף ץ) are display-only. */
export type BaseLetter = (typeof BASE_LETTERS)[number]

export interface Tile {
  readonly id: number
  readonly letter: BaseLetter
  readonly points: number
  /**
   * A wool ball (כדור צמר): worth 0 points and may stand for any letter, chosen by the player who lays it.
   * Only exists in games of two people.
   */
  readonly wild?: boolean
  /** A wool ball whose letter has been chosen (`letter` is that letter); in a rack it is still unbound. */
  readonly bound?: boolean
}

export type PlayerId = 0 | 1

/** Board square types: letter/word multipliers, the pot gem (קופה) and the opening star. */
export type Premium = 'DL' | 'TL' | 'DW' | 'TW' | 'GEM' | 'START'

export interface Cell {
  readonly row: number
  readonly col: number
}

/**
 * Where this game's bonus pedestals are. The layout is drawn at random when a game is created,
 * so every game has a different board. Keys are `row * GRID_SIZE + col`.
 */
export interface BoardLayout {
  readonly bonuses: ReadonlyMap<number, Premium>
}

export interface BoardTile {
  readonly tile: Tile
  /** Who placed (or last stole) this tile. */
  readonly owner: PlayerId
}

/** The single shared grid. Columns read right-to-left on screen, so increasing `col` is reading order. */
export type Board = readonly (readonly (BoardTile | null)[])[]

export interface Placement extends Cell {
  readonly tile: Tile
}

/** `across` runs along increasing columns (right to left on screen); `down` along increasing rows. */
export type Direction = 'across' | 'down'

/** A word on the board, identified by its first cell, direction and length. */
export interface WordRef extends Cell {
  readonly dir: Direction
  readonly length: number
}

/** A lock's strength: how many turns (of either player) it keeps its square blocked. */
export type LockValue = 3 | 5

/** A lock sitting on an empty board square: no letter can be placed there while it holds. */
export interface Lock extends Cell {
  /** Turns (either player's) the lock still holds; it is removed when this reaches 0. */
  readonly turnsLeft: number
  /** The player who spent a turn placing it. */
  readonly owner: PlayerId
}

export interface PlayerState {
  readonly id: PlayerId
  readonly name: string
  readonly rack: readonly Tile[]
  readonly score: number
  /** Values of the locks this player has not used yet. */
  readonly locksLeft: readonly LockValue[]
}

export type Move =
  | { readonly kind: 'play'; readonly placements: readonly Placement[] }
  | { readonly kind: 'steal'; readonly victim: WordRef; readonly placements: readonly Placement[] }
  | { readonly kind: 'lock'; readonly row: number; readonly col: number; readonly value: LockValue }
  | { readonly kind: 'exchange' }
  | { readonly kind: 'pass' }

export interface GameEvent {
  readonly turnNumber: number
  readonly kind: 'play' | 'steal' | 'lock' | 'exchange' | 'pass'
  readonly player: PlayerId
  /** Main word in display form (with final letter). Empty for exchange/pass. */
  readonly word: string
  /** Cross-words formed by the same move. */
  readonly extraWords: readonly string[]
  readonly victimWord?: string
  /** For a lock move: the strength of the lock that was placed. */
  readonly lockValue?: LockValue
  readonly score: number
  readonly potWon: number
  readonly placed: readonly Cell[]
  /** Newly covered premium squares, for the glow animation. */
  readonly premiumCells: readonly Cell[]
}

export type GameStatus = 'playing' | 'over'

export interface GameState {
  readonly players: readonly [PlayerState, PlayerState]
  readonly board: Board
  /** The randomly drawn bonus pedestals for this game. */
  readonly layout: BoardLayout
  readonly bag: readonly Tile[]
  readonly pot: number
  /** Active locks on board tiles. */
  readonly locks: readonly Lock[]
  readonly turn: PlayerId
  readonly turnNumber: number
  readonly consecutivePasses: number
  readonly status: GameStatus
  readonly log: readonly GameEvent[]
}

export interface WordLookup {
  has(word: string): boolean
}
