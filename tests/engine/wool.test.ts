import { describe, expect, it } from 'vitest'
import { CENTER, WOOL_BALLS } from '@/engine/constants'
import { emptyBoard } from '@/engine/grid'
import { mulberry32 } from '@/engine/rng'
import { applyMove, checkMove, createGame } from '@/engine/rules'
import { bindWool, createBag, woolBall } from '@/engine/tiles'
import type { GameState } from '@/engine/types'
import { dict, stateWith, at, tile } from '../helpers'

describe('wool balls (כדורי צמר)', () => {
  it('are only in the bag when asked for', () => {
    expect(createBag(mulberry32(1)).some((t) => t.wild)).toBe(false)
    expect(createBag(mulberry32(1), WOOL_BALLS).filter((t) => t.wild)).toHaveLength(WOOL_BALLS)
    expect(createGame(mulberry32(1)).bag.some((t) => t.wild)).toBe(false)
  })

  it('stand for the chosen letter and score nothing', () => {
    const ball = woolBall(500)
    const state: GameState = {
      ...stateWith(emptyBoard(), 'דלהוזח'),
    }
    const withBall: GameState = {
      ...state,
      players: [{ ...state.players[0], rack: [...state.players[0].rack.slice(0, 1), ball] }, state.players[1]],
    }
    const d = withBall.players[0].rack[0] // ד
    const move = {
      kind: 'play' as const,
      placements: [at(CENTER, CENTER, d), at(CENTER, CENTER + 1, bindWool(ball, 'ג'))],
    }
    const checked = checkMove(withBall, move, dict)
    expect(checked.ok).toBe(true) // דג
    if (!checked.ok) return
    expect(checked.resolution.words[0].text).toBe('דג')
    const result = applyMove(withBall, move, dict, mulberry32(1))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.state.board[CENTER][CENTER + 1]?.tile).toMatchObject({ letter: 'ג', wild: true, points: 0 })
  })

  it('must have a letter chosen, and cannot be faked from a normal tile', () => {
    const ball = woolBall(501)
    const base = stateWith(emptyBoard(), 'דלהוזח')
    const state: GameState = {
      ...base,
      players: [{ ...base.players[0], rack: [base.players[0].rack[0], ball] }, base.players[1]],
    }
    const d = state.players[0].rack[0]
    const unbound = checkMove(state, { kind: 'play', placements: [at(CENTER, CENTER, d), at(CENTER, CENTER + 1, ball)] }, dict)
    expect(unbound.ok).toBe(false)
    const fake = checkMove(
      state,
      { kind: 'play', placements: [at(CENTER, CENTER, d), at(CENTER, CENTER + 1, { ...tile('ג', 0), id: d.id + 99 })] },
      dict,
    )
    expect(fake.ok).toBe(false)
  })
})
