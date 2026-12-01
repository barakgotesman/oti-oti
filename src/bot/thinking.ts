import type { Rng } from '../engine/rng'
import type { BotDifficultyConfig } from './config'

/** The bot never stops thinking before this share of its time limit, unless the player hurries it. */
const MIN_THINK_SHARE = 0.55
/** With nothing to think about (it must exchange or pass) the bot only deliberates this long. */
const IDLE_THINK_MS = 2000

/**
 * How many of the bot's candidate moves it has thought of after thinking for `elapsedMs`. Ideas come
 * quickly at first and slow down, and `thoughtCoverage` caps the share of all moves it will ever spot
 * (a weaker bot overlooks more). It always has at least one idea when any move exists, so a bot hurried
 * at once plays a near-random move instead of nothing.
 *
 * @param total How many candidate moves exist.
 * @param elapsedMs How long the bot has been thinking.
 * @param config The difficulty, which sets the time limit and the coverage.
 */
export function ideasKnown(total: number, elapsedMs: number, config: BotDifficultyConfig): number {
  if (total === 0) return 0
  const x = Math.min(1, Math.max(0, elapsedMs / config.thinkingTimeMs))
  const progress = 1 - (1 - x) ** 2
  return Math.min(total, Math.max(1, Math.round(total * config.thoughtCoverage * progress)))
}

/**
 * How long the bot spends on this turn when nobody hurries it: a random share of its time limit, so
 * turns don't all take the same time. Shorter thinking means fewer ideas (see `ideasKnown`).
 *
 * @param candidateCount How many candidate moves it found.
 * @param config The difficulty, which sets the time limit.
 * @param rng Randomness source.
 */
export function thinkDuration(candidateCount: number, config: BotDifficultyConfig, rng: Rng): number {
  if (candidateCount === 0) return Math.min(IDLE_THINK_MS, config.thinkingTimeMs)
  return Math.round(config.thinkingTimeMs * (MIN_THINK_SHARE + (1 - MIN_THINK_SHARE) * rng()))
}
