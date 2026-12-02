import { normalize } from './letters'
import { shuffle, type Rng } from './rng'
import type { BaseLetter, Tile } from './types'

interface LetterSpec {
  readonly count: number
  readonly points: number
}

/**
 * Hebrew Scrabble-style distribution. Points follow how often a letter appears in Hebrew words:
 * the four most frequent letters are worth 1, and the value rises as the letter gets rarer (up to 5).
 */
export const DISTRIBUTION: Readonly<Record<BaseLetter, LetterSpec>> = {
  י: { count: 10, points: 1 },
  ו: { count: 10, points: 1 },
  ה: { count: 9, points: 1 },
  ל: { count: 6, points: 1 },
  א: { count: 6, points: 2 },
  ת: { count: 6, points: 2 },
  ר: { count: 6, points: 2 },
  מ: { count: 5, points: 2 },
  ב: { count: 4, points: 2 },
  ש: { count: 4, points: 3 },
  נ: { count: 4, points: 3 },
  ד: { count: 4, points: 3 },
  ע: { count: 4, points: 3 },
  כ: { count: 4, points: 3 },
  ח: { count: 3, points: 3 },
  ק: { count: 3, points: 4 },
  פ: { count: 3, points: 4 },
  ס: { count: 2, points: 4 },
  ג: { count: 2, points: 4 },
  ט: { count: 2, points: 5 },
  ז: { count: 2, points: 5 },
  צ: { count: 2, points: 5 },
}

/**
 * A tile for a letter with its real point value from `DISTRIBUTION`. Used wherever the UI shows tiles
 * outside the bag (logo, title board, how-to-play examples), so those never display invented numbers.
 *
 * @param letter Any Hebrew letter; a final form (ך ם ן ף ץ) is folded to its base form.
 * @param id Unique tile id.
 */
export function tileFor(letter: string, id: number): Tile {
  const base = normalize(letter) as BaseLetter
  return { id, letter: base, points: DISTRIBUTION[base].points }
}

/**
 * A fresh shuffled bag with the full letter distribution.
 *
 * @param rng Source of randomness.
 * @param woolBalls How many wool balls (wild tiles) to add; 0 unless two people play.
 */
export function createBag(rng: Rng, woolBalls = 0): Tile[] {
  const tiles: Tile[] = []
  let id = 0
  for (const [letter, spec] of Object.entries(DISTRIBUTION) as [BaseLetter, LetterSpec][]) {
    for (let i = 0; i < spec.count; i++) {
      tiles.push({ id: id++, letter, points: spec.points })
    }
  }
  for (let i = 0; i < woolBalls; i++) tiles.push(woolBall(id++))
  return shuffle(tiles, rng)
}

/**
 * An unbound wool ball (כדור צמר). Its `letter` is only a placeholder until a player binds it.
 *
 * @param id Unique tile id.
 */
export function woolBall(id: number): Tile {
  return { id, letter: 'א', points: 0, wild: true }
}

/**
 * The wool ball standing for a chosen letter, as it sits on the board (same id, still worth 0).
 *
 * @param ball The wool ball from the rack.
 * @param letter The letter it stands for; a final form is folded to its base form.
 */
export function bindWool(ball: Tile, letter: string): Tile {
  return { ...ball, letter: normalize(letter) as BaseLetter, points: 0, wild: true, bound: true }
}
