import { describe, expect, it } from 'vitest'
import { DIFFICULTIES } from '@/bot/config'
import { chooseBotMove } from '@/bot/search'
import { mulberry32 } from '@/engine/rng'
import { applyMove, createGame } from '@/engine/rules'
import { botConfigFor, seatNames, type GameSetup } from '@/store/setup'
import { dict } from '../helpers'

describe('bot vs bot', () => {
  it('plays a whole game to a legal end, each bot using its own difficulty from either seat', () => {
    const setup: GameSetup = [{ kind: 'bot', difficulty: 'easy' }, { kind: 'bot', difficulty: 'hard' }]
    const rng = mulberry32(2024)
    let state = createGame(mulberry32(11), seatNames(setup))
    const movers = new Set<number>()
    for (let i = 0; i < 400 && state.status === 'playing'; i++) {
      const config = botConfigFor(setup, state.turn)
      expect(config).not.toBeNull()
      const move = chooseBotMove(state, dict, config ?? DIFFICULTIES.medium, rng)
      const result = applyMove(state, move, dict, rng)
      expect(result.ok).toBe(true)
      if (!result.ok) return
      movers.add(result.event.player)
      state = result.state
    }
    expect(state.status).toBe('over')
    expect([...movers].sort()).toEqual([0, 1]) // both seats really took turns
  })

  it('also works with the stronger bot in the first seat, and names the two cats differently', () => {
    const setup: GameSetup = [{ kind: 'bot', difficulty: 'hard' }, { kind: 'bot', difficulty: 'medium' }]
    const rng = mulberry32(7)
    let state = createGame(mulberry32(3), seatNames(setup))
    for (let i = 0; i < 400 && state.status === 'playing'; i++) {
      const move = chooseBotMove(state, dict, botConfigFor(setup, state.turn) ?? DIFFICULTIES.medium, rng)
      const result = applyMove(state, move, dict, rng)
      expect(result.ok).toBe(true)
      if (!result.ok) return
      state = result.state
    }
    expect(state.status).toBe('over')
    expect(state.players[0].name).toBe('חתולי')
    expect(state.players[1].name).toBe('חתולון')
  })
})

describe('a bot that opens the game', () => {
  it('never spends its first move on a lock, which the rules only allow after the first word', () => {
    for (const level of ['easy', 'medium', 'hard'] as const) {
      for (let seed = 1; seed <= 60; seed++) {
        const state = createGame(mulberry32(seed))
        const move = chooseBotMove(state, dict, DIFFICULTIES[level], mulberry32(seed))
        expect(move.kind).not.toBe('lock')
        expect(applyMove(state, move, dict, mulberry32(seed)).ok).toBe(true)
      }
    }
  })
})

