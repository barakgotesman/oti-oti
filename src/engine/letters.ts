import type { Tile } from './types'

const FINAL_TO_BASE: Readonly<Record<string, string>> = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' }
const BASE_TO_FINAL: Readonly<Record<string, string>> = { כ: 'ך', מ: 'ם', נ: 'ן', פ: 'ף', צ: 'ץ' }

const FINAL_LETTERS = /[ךםןףץ]/g

/**
 * Folds final letter forms into their base form so every comparison uses one alphabet.
 * Called for every word when the dictionary is built (hundreds of thousands), hence the regex fast path.
 */
export function normalize(word: string): string {
  return word.replace(FINAL_LETTERS, (c) => FINAL_TO_BASE[c])
}

/** Display form of a letter: the final form when it ends a word. */
export function displayLetter(letter: string, isLast: boolean): string {
  return isLast ? (BASE_TO_FINAL[letter] ?? letter) : letter
}

/** Normalized word -> display word (last letter in final form). */
export function toDisplayWord(word: string): string {
  const letters = Array.from(normalize(word))
  return letters.map((c, i) => displayLetter(c, i === letters.length - 1)).join('')
}

export function wordOf(tiles: readonly Tile[]): string {
  return tiles.map((t) => t.letter).join('')
}

/** Anagram key: letters sorted, so two words are anagrams iff their keys match. */
export function sortKey(word: string): string {
  return word.split('').sort().join('')
}
