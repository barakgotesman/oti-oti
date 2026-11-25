import { shuffle, type Rng } from './rng'
import type { BaseLetter, Tile } from './types'

interface LetterSpec {
  readonly count: number
  readonly points: number
}

/** Hebrew Scrabble-style distribution: common letters are cheap and plentiful. */
export const DISTRIBUTION: Readonly<Record<BaseLetter, LetterSpec>> = {
  י: { count: 10, points: 1 },
  ו: { count: 10, points: 1 },
  ה: { count: 9, points: 1 },
  ל: { count: 6, points: 1 },
  ר: { count: 6, points: 1 },
  ת: { count: 6, points: 1 },
  א: { count: 6, points: 1 },
  מ: { count: 5, points: 2 },
  נ: { count: 4, points: 2 },
  ב: { count: 4, points: 2 },
  ש: { count: 4, points: 2 },
  ד: { count: 4, points: 2 },
  כ: { count: 4, points: 3 },
  ע: { count: 4, points: 3 },
  ח: { count: 3, points: 3 },
  ק: { count: 3, points: 3 },
  פ: { count: 3, points: 3 },
  ס: { count: 2, points: 4 },
  ג: { count: 2, points: 4 },
  ט: { count: 2, points: 4 },
  ז: { count: 2, points: 4 },
  צ: { count: 2, points: 5 },
}

export function createBag(rng: Rng): Tile[] {
  const tiles: Tile[] = []
  let id = 0
  for (const [letter, spec] of Object.entries(DISTRIBUTION) as [BaseLetter, LetterSpec][]) {
    for (let i = 0; i < spec.count; i++) {
      tiles.push({ id: id++, letter, points: spec.points })
    }
  }
  return shuffle(tiles, rng)
}
