import { describe, expect, it } from 'vitest'
import { CENTER, POT_ANTE } from '@/engine/constants'
import { emptyBoard } from '@/engine/grid'
import { mulberry32 } from '@/engine/rng'
import { applyMove, checkMove } from '@/engine/rules'
import { dict, tiles, put, stateWith, at } from '../helpers'

describe('applyMove', () => {
  it('plays a word, scores it, refills the rack and feeds the pot', () => {
    const state = stateWith(emptyBoard(), 'דגלאבהו')
    const rack = state.players[0].rack
    const placements = [at(CENTER, CENTER, rack[0]), at(CENTER, CENTER + 1, rack[1])]
    const result = applyMove(state, { kind: 'play', placements }, dict, mulberry32(1))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.state.board[CENTER][CENTER]?.owner).toBe(0)
    expect(result.state.players[0].rack).toHaveLength(7)
    expect(result.state.players[0].score).toBe(4)
    expect(result.state.pot).toBe(POT_ANTE)
    expect(result.state.turn).toBe(1)
    expect(result.event.word).toBe('דג')
  })

  it('rejects tiles the player does not hold', () => {
    const state = stateWith(emptyBoard(), 'אבגדהוז')
    const stray = tiles('דג')
    const result = applyMove(
      state,
      { kind: 'play', placements: [at(CENTER, CENTER, stray[0]), at(CENTER, CENTER + 1, stray[1])] },
      dict,
      mulberry32(1),
    )
    expect(result.ok).toBe(false)
  })

  it('wins the pot when a tile lands on a gem pedestal', () => {
    // "אל" sits on row 1; ל on the gem pedestal above the א (0,8) makes "לא" down.
    const { board } = put(emptyBoard(), 1, 8, 'across', 'אל', 1)
    const state = stateWith(board, 'לבגדהוז', { pot: 20 })
    const l = state.players[0].rack[0]
    const checked = checkMove(state, { kind: 'play', placements: [at(0, 8, l)] }, dict)
    expect(checked.ok).toBe(true)
    if (!checked.ok) return
    expect(checked.potWon).toBe(20 + POT_ANTE)
    const played = applyMove(state, { kind: 'play', placements: [at(0, 8, l)] }, dict, mulberry32(1))
    expect(played.ok && played.state.pot).toBe(0)
  })
})
