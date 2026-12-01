import { DIFFICULTIES, type BotDifficultyConfig, type Difficulty } from '../bot/config'
import type { PlayerId } from '../engine/types'

/** One seat at the table: a person with a name, or a bot of a given strength. */
export type PlayerSetup =
  | { readonly kind: 'human'; readonly name: string }
  | { readonly kind: 'bot'; readonly difficulty: Difficulty }

/** Who plays the two seats. Seat 0 is the first player (right panel), seat 1 the second (left panel). */
export type GameSetup = readonly [PlayerSetup, PlayerSetup]

/** The longest name a human can have, so it fits the panel title. */
export const MAX_NAME_LENGTH = 12
/** The cat's name (and the first cat's in a bot-vs-bot game). */
export const BOT_NAME = 'חתולי'
/** The second cat's name when both seats are bots, so the two can be told apart. */
export const BOT_NAME_TWO = 'חתולון'

const DIFFICULTY_VALUES: readonly string[] = ['easy', 'medium', 'hard']

/**
 * The setup a first-time player sees: themself against a medium cat.
 *
 * @param difficulty The cat's strength (defaults to medium).
 */
export function defaultSetup(difficulty: Difficulty = 'medium'): GameSetup {
  return [
    { kind: 'human', name: 'אתה' },
    { kind: 'bot', difficulty },
  ]
}

/** Whether a seat is played by a person. */
export function isHuman(setup: GameSetup, seat: PlayerId): boolean {
  return setup[seat].kind === 'human'
}

/** How many of the two seats are played by people (0, 1 or 2). */
export function humanCount(setup: GameSetup): number {
  return (isHuman(setup, 0) ? 1 : 0) + (isHuman(setup, 1) ? 1 : 0)
}

/**
 * The seat of the only human in the game, or `null` when there are two humans or none. The game talks to
 * a lone human in the second person ("הנחת", "קיבלת") and about everyone else by name.
 */
export function soleHuman(setup: GameSetup): PlayerId | null {
  if (humanCount(setup) !== 1) return null
  return isHuman(setup, 0) ? 0 : 1
}

/**
 * The display name of a seat: a human's trimmed name (or "שחקן 1/2" when left empty, with " 2" added if both
 * humans typed the same name), and the cat's name for a bot ("חתולי", or "חתולון" for the second seat when
 * both are bots).
 */
export function seatName(setup: GameSetup, seat: PlayerId): string {
  const player = setup[seat]
  if (player.kind === 'bot') return seat === 1 && setup[0].kind === 'bot' ? BOT_NAME_TWO : BOT_NAME
  const name = player.name.trim().slice(0, MAX_NAME_LENGTH) || `שחקן ${seat + 1}`
  const first = setup[0]
  if (seat === 1 && first.kind === 'human' && seatName(setup, 0) === name) return `${name} 2`
  return name
}

/** Both seats' display names, in seat order (what `createGame` takes). */
export function seatNames(setup: GameSetup): readonly [string, string] {
  return [seatName(setup, 0), seatName(setup, 1)]
}

/**
 * The bot settings for a seat, or `null` when a person plays it.
 *
 * @param seat The seat to look up.
 */
export function botConfigFor(setup: GameSetup, seat: PlayerId): BotDifficultyConfig | null {
  const player = setup[seat]
  return player.kind === 'bot' ? DIFFICULTIES[player.difficulty] : null
}

/**
 * Checks one player of untrusted data (a saved game, the remembered setup), returning a clean copy or null.
 */
function cleanPlayer(value: unknown): PlayerSetup | null {
  if (typeof value !== 'object' || value === null) return null
  const player = value as { kind?: unknown; name?: unknown; difficulty?: unknown }
  if (player.kind === 'human') {
    return { kind: 'human', name: typeof player.name === 'string' ? player.name.trim().slice(0, MAX_NAME_LENGTH) : '' }
  }
  if (player.kind === 'bot' && typeof player.difficulty === 'string' && DIFFICULTY_VALUES.includes(player.difficulty)) {
    return { kind: 'bot', difficulty: player.difficulty as Difficulty }
  }
  return null
}

/**
 * Validates and cleans a setup that came from storage: names are trimmed and shortened, unknown
 * difficulties are rejected.
 *
 * @param value Anything (usually parsed JSON).
 * @returns A safe setup, or `null` when the value is not a usable setup.
 */
export function sanitizeSetup(value: unknown): GameSetup | null {
  if (!Array.isArray(value) || value.length !== 2) return null
  const first = cleanPlayer(value[0])
  const second = cleanPlayer(value[1])
  return first === null || second === null ? null : [first, second]
}
