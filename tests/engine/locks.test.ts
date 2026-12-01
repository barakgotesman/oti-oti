import { describe, expect, it } from 'vitest'
import { CENTER, LOCKED_REASON } from '@/engine/constants'
import { emptyBoard } from '@/engine/grid'
import { mulberry32 } from '@/engine/rng'
import { applyMove, checkLock, checkMove } from '@/engine/rules'
import type { GameState, PlayerId } from '@/engine/types'
import { dict, put, stateWith, at } from '../helpers'

describe('locks', () => {
  const laid = put(emptyBoard(), CENTER, CENTER, 'across', 'דג', 1)
  const lockOn = (state: GameState, row: number, col: number, turnsLeft = 3) => ({
    ...state,
    locks: [{ row, col, turnsLeft, owner: 1 as PlayerId }],
  })
  const next = { row: CENTER, col: CENTER + 2 } // the square that would turn דג into דגל

  it('costs the turn, spends the lock, and is not a pass', () => {
    const state = stateWith(laid.board, 'לאבהוזח')
    const result = applyMove(state, { kind: 'lock', ...next, value: 5 }, dict, mulberry32(1))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.event.kind).toBe('lock')
    expect(result.event.lockValue).toBe(5)
    expect(result.state.turn).toBe(1)
    expect(result.state.players[0].locksLeft).toEqual([3, 3])
    expect(result.state.players[0].rack).toEqual(state.players[0].rack) // nothing drawn or played
    expect(result.state.players[0].score).toBe(0)
    expect(result.state.consecutivePasses).toBe(0)
    expect(result.state.board).toEqual(state.board) // the lock is not a tile
    expect(result.state.locks).toEqual([{ ...next, turnsLeft: 5, owner: 0 }])
  })

  it('only goes on a free, empty, playable square, with a lock the player still has', () => {
    const state = stateWith(laid.board, 'לאבהוזח')
    expect(checkLock(state, { kind: 'lock', ...next, value: 3 })).toBeNull()
    expect(checkLock(state, { kind: 'lock', row: CENTER, col: CENTER, value: 3 })).not.toBeNull() // a tile is there
    expect(checkLock(state, { kind: 'lock', row: 0, col: 0, value: 3 })).not.toBeNull() // outside the board
    expect(checkLock(lockOn(state, next.row, next.col), { kind: 'lock', ...next, value: 3 })).not.toBeNull()
    const spent = { ...state, players: [{ ...state.players[0], locksLeft: [3] }, state.players[1]] as GameState['players'] }
    expect(checkLock(spent, { kind: 'lock', ...next, value: 5 })).not.toBeNull()
  })

  it('waits for the first word, so the opening stars cannot be walled off', () => {
    const state = stateWith(emptyBoard(), 'לאבהוזח')
    expect(checkLock(state, { kind: 'lock', row: CENTER, col: CENTER, value: 3 })).not.toBeNull()
  })

  it('can lock a bonus pedestal square', () => {
    const state = stateWith(laid.board, 'לאבהוזח')
    expect(checkLock(state, { kind: 'lock', row: 0, col: 5, value: 3 })).toBeNull() // the TW pedestal in the test layout
  })

  it('blocks any letter from landing on the locked square', () => {
    const state = stateWith(laid.board, 'לאבהוזח')
    const l = state.players[0].rack[0]
    const extend = [at(next.row, next.col, l)] // דג + ל = דגל
    expect(checkMove(state, { kind: 'play', placements: extend }, dict).ok).toBe(true)
    const blocked = checkMove(lockOn(state, next.row, next.col), { kind: 'play', placements: extend }, dict)
    expect(blocked.ok).toBe(false)
    if (!blocked.ok) expect(blocked.reason).toBe(LOCKED_REASON)
  })

  it('does not block squares elsewhere', () => {
    const state = stateWith(laid.board, 'לאבהוזח')
    const l = state.players[0].rack[0]
    const elsewhere = lockOn(state, next.row + 3, next.col)
    expect(checkMove(elsewhere, { kind: 'play', placements: [at(next.row, next.col, l)] }, dict).ok).toBe(true)
  })

  it('stops a steal from laying a tile on the locked square', () => {
    const state = lockOn(stateWith(laid.board, 'לאבהוזח'), next.row, next.col)
    const victim = { row: CENTER, col: CENTER, dir: 'across' as const, length: 2 }
    const placements = [at(CENTER, CENTER, laid.tiles[0]), at(CENTER, CENTER + 1, laid.tiles[1]), at(next.row, next.col, state.players[0].rack[0])]
    expect(checkMove(state, { kind: 'steal', victim, placements }, dict).ok).toBe(false)
  })

  it('holds for its value in turns of either player, then expires', () => {
    let state = stateWith(laid.board, 'לאבהוזח')
    const first = applyMove(state, { kind: 'lock', ...next, value: 3 }, dict, mulberry32(1))
    expect(first.ok).toBe(true)
    if (!first.ok) return
    state = first.state
    const remaining: number[] = []
    for (let i = 0; i < 3; i++) {
      remaining.push(state.locks.length === 0 ? 0 : state.locks[0].turnsLeft)
      const after = applyMove(state, { kind: 'pass' }, dict, mulberry32(1))
      expect(after.ok).toBe(true)
      if (!after.ok) return
      state = after.state
    }
    expect(remaining).toEqual([3, 2, 1])
    expect(state.locks).toEqual([]) // blocked the opponent, you, then the opponent again
  })
})
