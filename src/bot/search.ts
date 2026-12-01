import type { Dictionary } from '../dictionary'
import { GRID_SIZE, RACK_SIZE, isPlayable, isStart, premiumAt } from '../engine/constants'
import { boardTileAt, isBoardEmpty, isLocked, stealableWords, wordCells } from '../engine/grid'
import { sortKey } from '../engine/letters'
import type { PlacedWord } from '../engine/placement'
import { shuffle, type Rng } from '../engine/rng'
import { checkMove } from '../engine/rules'
import type { GameState, LockValue, Move, Placement, Tile } from '../engine/types'
import type { BotDifficultyConfig } from './config'
import { ideasKnown } from './thinking'

export interface Candidate {
  readonly move: Move
  readonly value: number
}

/** Every word a move forms (main word and cross-words) must be common enough for this difficulty. */
function withinTier(words: readonly PlacedWord[], dict: Dictionary, config: BotDifficultyConfig): boolean {
  return words.every((w) => dict.tierOf(w.text) <= config.maxDictionaryTier)
}

/** Longest word the bot will try to build in one go. */
const MAX_WINDOW = 9

const lettersOf = (tiles: readonly Tile[]): string => tiles.map((t) => t.letter).join('')

interface TileSubset {
  readonly tiles: readonly Tile[]
  readonly key: string
}

/** Distinct (by letters) sub-multisets of the rack, grouped by size. */
function rackSubsetsBySize(rack: readonly Tile[]): TileSubset[][] {
  const bySize: Map<string, TileSubset>[] = Array.from({ length: rack.length + 1 }, () => new Map())
  for (let mask = 1; mask < 1 << rack.length; mask++) {
    const tiles = rack.filter((_, i) => (mask & (1 << i)) !== 0)
    const key = sortKey(lettersOf(tiles))
    if (!bySize[tiles.length].has(key)) bySize[tiles.length].set(key, { tiles, key })
  }
  return bySize.map((m) => [...m.values()])
}

/** Orders `pool` tiles to spell `word`. The caller guarantees the letters match exactly. */
function arrange(word: string, pool: readonly Tile[]): Tile[] {
  const remaining = [...pool]
  return Array.from(word, (letter) => remaining.splice(remaining.findIndex((t) => t.letter === letter), 1)[0])
}

/**
 * Every legal play: slide a window (2..MAX_WINDOW cells) along each row and column. Letters already
 * on the board are fixed; the empty cells are filled from rack subsets whose letters, together with
 * the fixed ones, spell a dictionary word (found through the anagram index).
 */
export function findPlays(state: GameState, dict: Dictionary, config: BotDifficultyConfig): Candidate[] {
  const me = state.players[state.turn]
  const board = state.board
  const empty = isBoardEmpty(board)
  const subsets = rackSubsetsBySize(me.rack)
  const out: Candidate[] = []

  for (const dir of ['across', 'down'] as const) {
    const at = (line: number, k: number) =>
      dir === 'across' ? { row: line, col: k } : { row: k, col: line }
    const filledAt = (line: number, k: number): boolean => {
      const { row, col } = at(line, k)
      return boardTileAt(board, row, col) !== null
    }
    const touchesPerp = (line: number, k: number): boolean => {
      const { row, col } = at(line, k)
      return dir === 'across'
        ? boardTileAt(board, row - 1, col) !== null || boardTileAt(board, row + 1, col) !== null
        : boardTileAt(board, row, col - 1) !== null || boardTileAt(board, row, col + 1) !== null
    }

    for (let line = 0; line < GRID_SIZE; line++) {
      for (let start = 0; start < GRID_SIZE; start++) {
        if (start > 0 && filledAt(line, start - 1)) continue
        for (let length = 2; length <= MAX_WINDOW && start + length <= GRID_SIZE; length++) {
          if (start + length < GRID_SIZE && filledAt(line, start + length)) continue

          const fixed: (Tile | null)[] = []
          let anchored = empty
          let onBoard = true
          for (let k = 0; k < length; k++) {
            const { row, col } = at(line, start + k)
            if (!isPlayable(state.layout, row, col)) onBoard = false
            const bt = boardTileAt(board, row, col)
            fixed.push(bt?.tile ?? null)
            if (bt !== null || touchesPerp(line, start + k)) anchored = true
            if (empty && isStart(row, col)) anchored = true
          }
          const need = fixed.filter((t) => t === null).length
          if (!onBoard || !anchored || need < 1 || need > Math.min(me.rack.length, config.maxTilesPerPlay)) continue
          if (empty && !Array.from({ length }, (_, k) => at(line, start + k)).some((c) => isStart(c.row, c.col))) continue

          const fixedLetters = fixed.flatMap((t) => (t === null ? [] : [t.letter])).join('')
          for (const subset of subsets[need]) {
            for (const word of dict.anagramsOf(sortKey(fixedLetters + lettersOf(subset.tiles)))) {
              if (word.length !== length || dict.tierOf(word) > config.maxDictionaryTier) continue
              if (!fixed.every((t, k) => t === null || word[k] === t.letter)) continue

              const pool = [...subset.tiles]
              const placements: Placement[] = []
              for (let k = 0; k < length; k++) {
                if (fixed[k] !== null) continue
                const index = pool.findIndex((t) => t.letter === word[k])
                const { row, col } = at(line, start + k)
                placements.push({ row, col, tile: pool.splice(index, 1)[0] })
              }
              const move: Move = { kind: 'play', placements }
              const checked = checkMove(state, move, dict)
              if (checked.ok && withinTier(checked.resolution.words, dict, config)) {
                out.push({ move, value: checked.gain })
              }
            }
          }
        }
      }
    }
  }
  return out
}

/**
 * Steals the bot "notices": with probability stealDetectionChance per turn it looks for steals at all.
 * The lifted word is re-laid in the same row/column, shifted so the longer word still covers its old spot.
 */
export function findSteals(
  state: GameState,
  dict: Dictionary,
  config: BotDifficultyConfig,
  rng: Rng,
): Candidate[] {
  const me = state.players[state.turn]
  const subsets = rackSubsetsBySize(me.rack)
  const out: Candidate[] = []
  if (rng() >= config.stealDetectionChance) return out

  for (const victim of stealableWords(state.board, me.id)) {
    const victimTiles = wordCells(victim).map(({ row, col }) => state.board[row][col]!.tile)
    for (let add = 1; add <= config.maxAnagramComplexity; add++) {
      for (const subset of subsets[add] ?? []) {
        const pool = [...victimTiles, ...subset.tiles]
        for (const word of dict.anagramsOf(sortKey(lettersOf(pool)))) {
          if (dict.tierOf(word) > config.maxDictionaryTier) continue
          const tiles = arrange(word, pool)
          for (let shift = 0; shift <= add; shift++) {
            const origin = victim.dir === 'across' ? victim.col - shift : victim.row - shift
            if (origin < 0 || origin + word.length > GRID_SIZE) continue
            const placements: Placement[] = tiles.map((tile, k) =>
              victim.dir === 'across'
                ? { row: victim.row, col: origin + k, tile }
                : { row: origin + k, col: victim.col, tile },
            )
            const move: Move = { kind: 'steal', victim, placements }
            const checked = checkMove(state, move, dict)
            if (checked.ok && withinTier(checked.resolution.words, dict, config)) {
              out.push({ move, value: checked.gain })
            }
          }
        }
      }
    }
  }
  return out
}

/** Identity of a candidate by the letters it lays down, used to drop near-duplicate shifts of one play. */
function candidateKey(c: Candidate): string {
  const tiles = c.move.kind === 'play' || c.move.kind === 'steal' ? c.move.placements : []
  return `${c.move.kind}:${lettersOf(tiles.map((p) => p.tile))}`
}

/**
 * Picks a move so the bot is not a perfect solver: candidates are de-duplicated by letters played,
 * then with probability `mistakeChance` a random move from the weaker half is chosen; otherwise a
 * score-weighted pick among the best `topCandidatePoolSize`.
 */
export function pickCandidate(candidates: readonly Candidate[], config: BotDifficultyConfig, rng: Rng): Candidate | null {
  if (candidates.length === 0) return null
  const best = new Map<string, Candidate>()
  for (const c of candidates) {
    const key = candidateKey(c)
    const prev = best.get(key)
    if (prev === undefined || c.value > prev.value) best.set(key, c)
  }
  const sorted = [...best.values()].sort((a, b) => b.value - a.value)

  if (sorted.length > 1 && rng() < config.mistakeChance) {
    const weaker = sorted.slice(Math.floor(sorted.length / 2))
    return weaker[Math.floor(rng() * weaker.length)]
  }

  const pool = sorted.slice(0, config.topCandidatePoolSize)
  const total = pool.reduce((sum, c) => sum + Math.max(1, c.value), 0)
  let roll = rng() * total
  for (const candidate of pool) {
    roll -= Math.max(1, candidate.value)
    if (roll <= 0) return candidate
  }
  return pool[pool.length - 1]
}

/** A square whose lock scores at least this much gets the bot's strongest lock. */
const BIG_LOCK_TARGET = 10

/**
 * How much blocking an empty square is worth to the bot: squares touching tiles are where words can
 * grow, so each neighbouring tile counts, and a premium square (especially the pot gem) is worth far
 * more than a plain one.
 */
function lockTargetScore(state: GameState, row: number, col: number): number {
  let score = 0
  for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
    const neighbour = boardTileAt(state.board, row + dr, col + dc)
    if (neighbour !== null) score += 1 + neighbour.tile.points
  }
  const premium = premiumAt(state.layout, row, col)
  if (premium !== null) score += premium === 'GEM' ? 12 : premium === 'TW' || premium === 'DW' ? 8 : 4
  return score
}

/**
 * Picks a square for the bot to lock, or `null` when it has no locks left or nothing worth locking.
 * Only empty squares next to a tile qualify (a lock anywhere else blocks nothing). With probability
 * `lockTargetSkill` it takes the best-scored square, otherwise a random candidate, and it saves its
 * 5-lock for a high-value square.
 */
export function findLock(state: GameState, config: BotDifficultyConfig, rng: Rng): Move | null {
  const me = state.players[state.turn]
  if (me.locksLeft.length === 0) return null
  if (isBoardEmpty(state.board)) return null // locks wait until the first word is down
  const candidates: { row: number; col: number; score: number }[] = []
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      if (!isPlayable(state.layout, row, col) || state.board[row][col] !== null) continue
      if (isLocked(state.locks, row, col)) continue
      const score = lockTargetScore(state, row, col)
      if (score > 0) candidates.push({ row, col, score })
    }
  }
  if (candidates.length === 0) return null
  const target =
    rng() < config.lockTargetSkill
      ? candidates.reduce((best, t) => (t.score > best.score ? t : best))
      : candidates[Math.floor(rng() * candidates.length)]
  const big = me.locksLeft.includes(5) && target.score >= BIG_LOCK_TARGET
  const value: LockValue = big ? 5 : me.locksLeft.includes(3) ? 3 : 5
  return { kind: 'lock', row: target.row, col: target.col, value }
}

/** Every move the bot could make this turn within its difficulty limits, in the random order it thinks of them. */
export interface BotPlan {
  readonly candidates: readonly Candidate[]
}

/**
 * Searches the position once, up front. The moves are shuffled because the bot "thinks of" them one by
 * one: whatever it has time for is a random sample, so a hurried bot misses the best move by luck.
 */
export function planBotTurn(state: GameState, dict: Dictionary, config: BotDifficultyConfig, rng: Rng): BotPlan {
  const found = [...findPlays(state, dict, config), ...findSteals(state, dict, config, rng)]
  return { candidates: shuffle(found, rng) }
}

/**
 * Decides the bot's move from the ideas it had time for (`ideasKnown`), under the same difficulty
 * limits as ever: a lock is only considered when the bot has locks left, its best known play is weak
 * (below `lockPlayCeiling`) and a `lockUseChance` roll succeeds, and `pickCandidate` still applies
 * mistakes and the top-pool weighting.
 *
 * @param elapsedMs How long the bot has been thinking; less time means fewer ideas.
 */
export function decideBotMove(
  state: GameState,
  plan: BotPlan,
  config: BotDifficultyConfig,
  elapsedMs: number,
  rng: Rng,
): Move {
  const known = plan.candidates.slice(0, ideasKnown(plan.candidates.length, elapsedMs, config))
  const bestValue = known.reduce((best, c) => Math.max(best, c.value), 0)
  const me = state.players[state.turn]
  if (me.locksLeft.length > 0 && bestValue < config.lockPlayCeiling && rng() < config.lockUseChance) {
    const lock = findLock(state, config, rng)
    if (lock !== null) return lock
  }
  const picked = pickCandidate(known, config, rng)
  if (picked !== null) return picked.move
  return state.bag.length >= RACK_SIZE ? { kind: 'exchange' } : { kind: 'pass' }
}

/** Chooses the bot's move as if it had its whole time limit (used by tests and bot-vs-bot play). */
export function chooseBotMove(
  state: GameState,
  dict: Dictionary,
  config: BotDifficultyConfig,
  rng: Rng,
): Move {
  return decideBotMove(state, planBotTurn(state, dict, config, rng), config, config.thinkingTimeMs, rng)
}
