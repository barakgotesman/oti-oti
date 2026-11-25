import { normalize, sortKey } from '../engine/letters'
import type { WordLookup } from '../engine/types'

/** 1 = everyday, 2 = broader vocabulary, 3 = rare / dictionary-only. */
export type DictionaryTier = 1 | 2 | 3

/** Either a plain word list (all Tier 1) or tier ("1" | "2" | "3") -> words, as built by build_dictionary.py. */
export type DictionarySource = Iterable<string> | Readonly<Record<string, Iterable<string>>>

/**
 * In-memory dictionary: O(1) validation, a frequency tier per word, and an anagram index for the
 * bot's search. Words are stored normalized (final letters folded) so lookups ignore final forms.
 */
export class Dictionary implements WordLookup {
  private readonly tiers = new Map<string, DictionaryTier>()
  private readonly anagrams = new Map<string, string[]>()

  constructor(source: DictionarySource) {
    const groups: [DictionaryTier, Iterable<string>][] =
      Symbol.iterator in source
        ? [[1, source as Iterable<string>]]
        : Object.entries(source).map(([tier, words]) => [Number(tier) as DictionaryTier, words])
    groups.sort((a, b) => a[0] - b[0])

    for (const [tier, words] of groups) {
      for (const raw of words) {
        const word = normalize(raw)
        if (this.tiers.has(word)) continue // a more common spelling already claimed it
        this.tiers.set(word, tier)
        const key = sortKey(word)
        const bucket = this.anagrams.get(key)
        if (bucket === undefined) this.anagrams.set(key, [word])
        else bucket.push(word)
      }
    }
  }

  get size(): number {
    return this.tiers.size
  }

  has(word: string): boolean {
    return this.tiers.has(normalize(word))
  }

  /** Frequency tier of a word; unknown words count as the rarest tier. */
  tierOf(word: string): DictionaryTier {
    return this.tiers.get(normalize(word)) ?? 3
  }

  /** All words made of exactly the letters in `key` (a sortKey). */
  anagramsOf(key: string): readonly string[] {
    return this.anagrams.get(key) ?? []
  }
}
