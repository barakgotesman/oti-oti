import type { DictionaryTier } from '../dictionary'

/** Limits that keep the bot human-like instead of a perfect solver. */
export interface BotDifficultyConfig {
  /** Rarest dictionary tier the bot will use (1 = only everyday words). Applies to every word a move forms. */
  readonly maxDictionaryTier: DictionaryTier
  /** How many top-scoring candidates the bot picks from (weighted random, never plain argmax). */
  readonly topCandidatePoolSize: number
  /** Chance, per stealable word, that the bot notices the steal opportunity at all. */
  readonly stealDetectionChance: number
  /** Most rack letters the bot will try adding to a stolen word. */
  readonly maxAnagramComplexity: number
  /** Pause before the bot acts, so the turn feels natural. */
  readonly thinkingDelayMs: number
}

export type Difficulty = 'easy' | 'medium' | 'hard'

export const DIFFICULTIES: Readonly<Record<Difficulty, BotDifficultyConfig>> = {
  easy: {
    maxDictionaryTier: 1,
    topCandidatePoolSize: 10,
    stealDetectionChance: 0.2,
    maxAnagramComplexity: 1,
    thinkingDelayMs: 1700,
  },
  medium: {
    maxDictionaryTier: 2,
    topCandidatePoolSize: 6,
    stealDetectionChance: 0.5,
    maxAnagramComplexity: 2,
    thinkingDelayMs: 1400,
  },
  hard: {
    maxDictionaryTier: 3,
    topCandidatePoolSize: 3,
    stealDetectionChance: 0.9,
    maxAnagramComplexity: 3,
    thinkingDelayMs: 1000,
  },
}

export const DIFFICULTY_LABELS: Readonly<Record<Difficulty, string>> = {
  easy: 'קל',
  medium: 'בינוני',
  hard: 'קשה',
}

/** Tooltip text explaining what each difficulty changes. */
export const DIFFICULTY_HINTS: Readonly<Record<Difficulty, string>> = {
  easy: 'חתולי משתמש רק במילים נפוצות, ומפספס הרבה גניבות',
  medium: 'מילים נפוצות ופחות נפוצות, וגונב מדי פעם',
  hard: 'כל המילים במילון, וגונב כמעט תמיד',
}

export const BOT_MEDIUM = DIFFICULTIES.medium
