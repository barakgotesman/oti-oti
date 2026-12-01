import { describe, expect, it } from 'vitest'
import { BOT_MEDIUM, DIFFICULTIES } from '@/bot/config'
import { chooseBotMove, decideBotMove, findPlays, planBotTurn } from '@/bot/search'
import { ideasKnown, thinkDuration } from '@/bot/thinking'
import { Dictionary } from '@/dictionary'
import { CENTER } from '@/engine/constants'
import { emptyBoard } from '@/engine/grid'
import { mulberry32 } from '@/engine/rng'
import { applyMove, checkLock, createGame } from '@/engine/rules'
import type { GameState, Placement } from '@/engine/types'
import { dict, put, stateWith } from '../helpers'

describe('bot', () => {
  it('only proposes plays the engine accepts', () => {
    const state = stateWith(emptyBoard(), 'שלומדגל')
    const plays = findPlays(state, dict, BOT_MEDIUM)
    expect(plays.length).toBeGreaterThan(0)
    for (const candidate of plays) {
      expect(applyMove(state, candidate.move, dict, mulberry32(1)).ok).toBe(true)
    }
  })

  it('builds on existing tiles', () => {
    const { board } = put(emptyBoard(), CENTER, CENTER, 'across', 'שלומ', 1)
    const state = { ...stateWith(board, 'אבדגלחט'), turn: 0 as const }
    const plays = findPlays(state, dict, BOT_MEDIUM)
    expect(plays.length).toBeGreaterThan(0)
    for (const candidate of plays) {
      expect(applyMove(state, candidate.move, dict, mulberry32(1)).ok).toBe(true)
    }
  })

  it('keeps every word it forms within the difficulty tier', () => {
    const tiered = new Dictionary({ '1': ['אל', 'לא'], '2': ['דג'], '3': ['דגל', 'שלום', 'מלך'] })
    expect([tiered.tierOf('לא'), tiered.tierOf('דג'), tiered.tierOf('שלום'), tiered.tierOf('אבגד')]).toEqual([1, 2, 3, 3])
    const state = stateWith(emptyBoard(), 'שלומדגא')
    const wordsOf = (placements: readonly Placement[]) => placements.map((p) => p.tile.letter).join('')
    for (const [level, allowed] of [
      ['easy', ['אל', 'לא']],
      ['medium', ['אל', 'לא', 'דג']],
    ] as const) {
      const plays = findPlays(state, tiered, DIFFICULTIES[level])
      expect(plays.length).toBeGreaterThan(0)
      for (const candidate of plays) {
        if (candidate.move.kind !== 'play') continue
        expect(allowed).toContain(wordsOf(candidate.move.placements))
      }
    }
    expect(findPlays(state, tiered, DIFFICULTIES.hard).length).toBeGreaterThan(
      findPlays(state, tiered, DIFFICULTIES.medium).length,
    )
  })

  it('caps the tiles an easy bot places in one play', () => {
    const state = stateWith(emptyBoard(), 'שלומדגל')
    const plays = findPlays(state, dict, DIFFICULTIES.easy)
    expect(plays.length).toBeGreaterThan(0)
    for (const candidate of plays) {
      if (candidate.move.kind !== 'play') continue
      expect(candidate.move.placements.length).toBeLessThanOrEqual(DIFFICULTIES.easy.maxTilesPerPlay)
    }
  })

  it('scores easy below medium below hard on average over seeded turns', () => {
    const { board } = put(emptyBoard(), CENTER, CENTER, 'across', 'שלומ', 1)
    // No locks left: this test measures play strength, and a lock turn scores nothing by design.
    const base = stateWith(board, 'אבדגלחט')
    const state = {
      ...base,
      turn: 0 as const,
      players: [{ ...base.players[0], locksLeft: [] }, base.players[1]] as GameState['players'],
    }
    const average = (level: 'easy' | 'medium' | 'hard'): number => {
      let total = 0
      const runs = 60
      for (let seed = 1; seed <= runs; seed++) {
        const move = chooseBotMove(state, dict, DIFFICULTIES[level], mulberry32(seed))
        const result = applyMove(state, move, dict, mulberry32(seed))
        if (result.ok) total += result.state.players[0].score - state.players[0].score
      }
      return total / runs
    }
    const [easy, medium, hard] = [average('easy'), average('medium'), average('hard')]
    expect(easy).toBeLessThan(medium)
    expect(medium).toBeLessThan(hard)
  })

  it('locks more often as the difficulty rises', () => {
    // A weak position (nothing worth playing) so the bot's lock roll is what decides the move.
    const { board } = put(emptyBoard(), CENTER, CENTER, 'across', 'שלומ', 1)
    const state = { ...stateWith(board, 'ץץץץץץץ'), turn: 0 as const }
    const lockRate = (level: 'easy' | 'medium' | 'hard'): number => {
      let locks = 0
      const runs = 150
      for (let seed = 1; seed <= runs; seed++) {
        if (chooseBotMove(state, dict, DIFFICULTIES[level], mulberry32(seed)).kind === 'lock') locks++
      }
      return locks / runs
    }
    const [easy, medium, hard] = [lockRate('easy'), lockRate('medium'), lockRate('hard')]
    expect(easy).toBeLessThan(medium)
    expect(medium).toBeLessThan(hard)
  }, 30_000)

  it('only ever picks legal locks', () => {
    const { board } = put(emptyBoard(), CENTER, CENTER, 'across', 'שלומ', 1)
    const state = { ...stateWith(board, 'ץץץץץץץ'), turn: 0 as const }
    for (let seed = 1; seed <= 100; seed++) {
      const move = chooseBotMove(state, dict, DIFFICULTIES.hard, mulberry32(seed))
      if (move.kind === 'lock') expect(checkLock(state, move)).toBeNull()
    }
  })

  it('thinks of more moves the longer it has, capped by its coverage, and always of at least one', () => {
    for (const level of ['easy', 'medium', 'hard'] as const) {
      const config = DIFFICULTIES[level]
      const known = [0, 1000, 3000, config.thinkingTimeMs].map((ms) => ideasKnown(200, ms, config))
      expect(known[0]).toBeGreaterThanOrEqual(1)
      expect([...known].sort((a, b) => a - b)).toEqual(known)
      expect(known[3]).toBe(Math.round(200 * config.thoughtCoverage))
      expect(ideasKnown(0, config.thinkingTimeMs, config)).toBe(0)
    }
    expect(ideasKnown(200, 10_000, DIFFICULTIES.easy)).toBeLessThan(ideasKnown(200, 10_000, DIFFICULTIES.hard))
  })

  it('never thinks past its time limit, and a bot with nothing to think about is quick', () => {
    for (const level of ['easy', 'medium', 'hard'] as const) {
      const config = DIFFICULTIES[level]
      for (let seed = 1; seed <= 50; seed++) {
        const ms = thinkDuration(10, config, mulberry32(seed))
        expect(ms).toBeLessThanOrEqual(config.thinkingTimeMs)
        expect(ms).toBeGreaterThan(0)
      }
      expect(thinkDuration(0, config, mulberry32(1))).toBeLessThanOrEqual(2000)
    }
  })

  it('plays worse when hurried than when it uses its time', () => {
    const { board } = put(emptyBoard(), CENTER, CENTER, 'across', 'שלומ', 1)
    const base = stateWith(board, 'אבדגלחט')
    const state = {
      ...base,
      turn: 0 as const,
      players: [{ ...base.players[0], locksLeft: [] }, base.players[1]] as GameState['players'],
    }
    const average = (elapsedMs: number): number => {
      let total = 0
      const runs = 40
      for (let seed = 1; seed <= runs; seed++) {
        const rng = mulberry32(seed)
        const plan = planBotTurn(state, dict, DIFFICULTIES.hard, rng)
        const result = applyMove(state, decideBotMove(state, plan, DIFFICULTIES.hard, elapsedMs, rng), dict, rng)
        if (result.ok) total += result.state.players[0].score - state.players[0].score
      }
      return total / runs
    }
    expect(average(0)).toBeLessThan(average(DIFFICULTIES.hard.thinkingTimeMs))
  })

  it('plays a whole bot-vs-bot game to a legal end', () => {
    const rng = mulberry32(99)
    let state = createGame(mulberry32(42))
    for (let i = 0; i < 300 && state.status === 'playing'; i++) {
      const move = chooseBotMove(state, dict, BOT_MEDIUM, rng)
      const result = applyMove(state, move, dict, rng)
      expect(result.ok).toBe(true)
      if (!result.ok) return
      state = result.state
    }
    expect(state.status).toBe('over')
  })
})
