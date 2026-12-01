import type { DictionaryTier } from '../dictionary'

/** Limits that keep the bot human-like instead of a perfect solver. */
export interface BotDifficultyConfig {
  /** Rarest dictionary tier the bot will use (1 = only everyday words). Applies to every word a move forms. */
  readonly maxDictionaryTier: DictionaryTier
  /** How many top-scoring candidates the bot picks from (weighted random, never plain argmax). */
  readonly topCandidatePoolSize: number
  /** Chance, once per turn, that the bot looks for steals at all. */
  readonly stealDetectionChance: number
  /** Most rack letters the bot will try adding to a stolen word. */
  readonly maxAnagramComplexity: number
  /** Chance that the bot blunders: it plays a random move from the weaker half of its candidates. */
  readonly mistakeChance: number
  /** Most rack tiles the bot will place in a single play (caps long words and full-rack bonuses). */
  readonly maxTilesPerPlay: number
  /** Real-time limit on a turn's thinking. The bot only knows the moves it had time to think of. */
  readonly thinkingTimeMs: number
  /** The most of all possible moves the bot can ever spot, even with its full time (1 = all of them). */
  readonly thoughtCoverage: number
  /** Chance, once per turn, that the bot even considers spending the turn on a lock. */
  readonly lockUseChance: number
  /** How well it aims a lock: 0 picks a random free tile, 1 always picks the best-scored target. */
  readonly lockTargetSkill: number
  /** The bot only locks when its best play scores below this, so it never trades a good move for a lock. */
  readonly lockPlayCeiling: number
}

export type Difficulty = 'easy' | 'medium' | 'hard'

export const DIFFICULTIES: Readonly<Record<Difficulty, BotDifficultyConfig>> = {
  easy: {
    maxDictionaryTier: 1,
    topCandidatePoolSize: 8,
    stealDetectionChance: 0.03,
    maxAnagramComplexity: 1,
    mistakeChance: 0.5,
    maxTilesPerPlay: 2,
    thinkingTimeMs: 6000,
    thoughtCoverage: 0.3,
    lockUseChance: 0.03,
    lockTargetSkill: 0,
    lockPlayCeiling: 6,
  },
  medium: {
    maxDictionaryTier: 2,
    topCandidatePoolSize: 6,
    stealDetectionChance: 0.5,
    maxAnagramComplexity: 2,
    mistakeChance: 0.1,
    maxTilesPerPlay: 5,
    thinkingTimeMs: 8000,
    thoughtCoverage: 0.65,
    lockUseChance: 0.15,
    lockTargetSkill: 0.5,
    lockPlayCeiling: 10,
  },
  hard: {
    maxDictionaryTier: 3,
    topCandidatePoolSize: 3,
    stealDetectionChance: 0.9,
    maxAnagramComplexity: 3,
    mistakeChance: 0,
    maxTilesPerPlay: 7,
    thinkingTimeMs: 10000,
    thoughtCoverage: 1,
    lockUseChance: 0.3,
    lockTargetSkill: 1,
    lockPlayCeiling: 15,
  },
}

export const DIFFICULTY_LABELS: Readonly<Record<Difficulty, string>> = {
  easy: 'קל',
  medium: 'בינוני',
  hard: 'קשה',
}

/** Tooltip text explaining what each difficulty changes. */
export const DIFFICULTY_HINTS: Readonly<Record<Difficulty, string>> = {
  easy: 'חתולי משתמש רק במילים נפוצות וקצרות, מפספס כמעט כל גניבה ומחשיב רק חלק מהמהלכים',
  medium: 'מילים נפוצות ופחות נפוצות, וגונב מדי פעם',
  hard: 'כל המילים במילון, וגונב כמעט תמיד',
}

export const BOT_MEDIUM = DIFFICULTIES.medium
