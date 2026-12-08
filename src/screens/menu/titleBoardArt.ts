import { tileFor } from '../../engine/tiles'
import type { Tile } from '../../engine/types'

/** Who "laid" a word on the title board; sets the tile colour like on the real board. */
export type ArtTone = 'silver' | 'bot'

/**
 * The crossword shown on the title-screen board, in the order it is played. Coordinates are the real board's
 * (the core is rows and columns 1..10) and every word covers or crosses one of the four centre stars, like a
 * real opening.
 */
const ART_WORDS: ReadonlyArray<{ word: string; row: number; col: number; dir: 'across' | 'down'; tone: ArtTone }> = [
  { word: 'בונוס', row: 5, col: 2, dir: 'across', tone: 'silver' },
  { word: 'הבל', row: 4, col: 2, dir: 'down', tone: 'bot' },
  { word: 'אמנה', row: 3, col: 4, dir: 'down', tone: 'bot' },
  { word: 'אותי', row: 3, col: 4, dir: 'across', tone: 'silver' },
  { word: 'סוס', row: 5, col: 6, dir: 'down', tone: 'bot' },
  { word: 'סוף', row: 7, col: 6, dir: 'across', tone: 'silver' },
]

/** One tile of the art in move order; a crossing cell appears with the first word that uses it. */
export interface ArtPlacement {
  readonly key: string
  readonly row: number
  readonly col: number
  readonly tile: Tile
  readonly tone: ArtTone
  /** Index of the move (word) that puts this tile down. */
  readonly move: number
}

/** What a move of the art is worth, which cells its word covers, and where its score pops up. */
export interface ArtMove {
  readonly score: number
  /** Every cell of the word, including crossing letters that were already on the board. */
  readonly keys: readonly string[]
  /** The cell of the word's last new tile, where the score pops up. */
  readonly anchor: string
}

/**
 * Lays {@link ART_WORDS} out. Crossing letters are shared, so they are placed once, by the
 * first word to need them; every word still scores all of its letters.
 *
 * @returns The ordered placements plus one move (score, cells, popup cell) per word.
 */
function buildArt(): { placements: ArtPlacement[]; moves: ArtMove[] } {
  const placements: ArtPlacement[] = []
  const moves: ArtMove[] = []
  const byKey = new Map<string, ArtPlacement>()
  let id = 0
  ART_WORDS.forEach(({ word, row, col, dir, tone }, move) => {
    const keys: string[] = []
    let score = 0
    let anchor = ''
    Array.from(word).forEach((letter, i) => {
      const r = dir === 'down' ? row + i : row
      const c = dir === 'across' ? col + i : col
      const key = `${r},${c}`
      let placed = byKey.get(key)
      if (!placed) {
        placed = { key, row: r, col: c, tile: tileFor(letter, id++), tone, move }
        byKey.set(key, placed)
        placements.push(placed)
        anchor = key
      }
      keys.push(key)
      score += placed.tile.points
    })
    moves.push({ score, keys, anchor })
  })
  return { placements, moves }
}

const ART = buildArt()

/** Every tile of the title-screen art, in move order. */
export const ART_PLACEMENTS: readonly ArtPlacement[] = ART.placements

/** Score, cells and popup cell of each move of the art. */
export const ART_MOVES: readonly ArtMove[] = ART.moves
