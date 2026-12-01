import type { Tile } from './types'

const FINAL_TO_BASE: Readonly<Record<string, string>> = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' }

const FINAL_LETTERS = /[ךםןףץ]/g

/**
 * Folds final letter forms into their base form so every comparison uses one alphabet. The game never
 * shows final forms: tiles, words and messages always use the base letter (כ מ נ פ צ).
 *
 * Called for every word when the dictionary is built (hundreds of thousands), hence the regex fast path.
 */
export function normalize(word: string): string {
  return word.replace(FINAL_LETTERS, (c) => FINAL_TO_BASE[c])
}

export function wordOf(tiles: readonly Tile[]): string {
  return tiles.map((t) => t.letter).join('')
}

/** Anagram key: letters sorted, so two words are anagrams iff their keys match. */
export function sortKey(word: string): string {
  return word.split('').sort().join('')
}
