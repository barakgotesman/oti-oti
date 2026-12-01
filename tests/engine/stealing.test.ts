import { describe, expect, it } from 'vitest'
import { CENTER, STEAL_BONUS } from '@/engine/constants'
import { emptyBoard, stealableWords } from '@/engine/grid'
import { previewMove } from '@/engine/preview'
import { mulberry32 } from '@/engine/rng'
import { applyMove, checkMove } from '@/engine/rules'
import { dict, put, stateWith, at } from '../helpers'

describe('stealing', () => {
  it('lists only uncrossed words that contain an opponent tile', () => {
    let board = put(emptyBoard(), CENTER, CENTER, 'across', 'דג', 1).board
    expect(stealableWords(board, 0)).toEqual([{ row: CENTER, col: CENTER, dir: 'across', length: 2 }])
    expect(stealableWords(board, 1)).toEqual([]) // your own word
    board = put(board, CENTER - 1, CENTER, 'down', 'אל', 1).board // crosses דג? no: (6,7),(7,7) share ד cell
    expect(stealableWords(board, 0).some((w) => w.dir === 'across' && w.length === 2)).toBe(false)
  })

  it('lifts the word and lets you re-lay it with an extra letter for a bonus', () => {
    const laid = put(emptyBoard(), CENTER, CENTER, 'across', 'דג', 1)
    const state = stateWith(laid.board, 'לאבהוזח')
    const l = state.players[0].rack[0]
    const victim = { row: CENTER, col: CENTER, dir: 'across' as const, length: 2 }
    const placements = [at(CENTER, CENTER, laid.tiles[0]), at(CENTER, CENTER + 1, laid.tiles[1]), at(CENTER, CENTER + 2, l)]
    const result = applyMove(state, { kind: 'steal', victim, placements }, dict, mulberry32(1))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.event.kind).toBe('steal')
    expect(result.event.victimWord).toBe('דג')
    expect(result.event.word).toBe('דגל')
    expect(result.state.board[CENTER][CENTER]?.owner).toBe(0)
    expect(result.state.players[0].score).toBeGreaterThanOrEqual(STEAL_BONUS)
  })

  it('can move a stolen word to a new spot, rearranged', () => {
    const laid = put(emptyBoard(), CENTER, CENTER, 'across', 'דג', 1)
    const state = stateWith(laid.board, 'לאבהוזח')
    const l = state.players[0].rack[0]
    const victim = { row: CENTER, col: CENTER, dir: 'across' as const, length: 2 }
    // ג+ל+ד = "גלד"? not in dict; "דגל" laid down the star column instead:
    const down = [at(CENTER, CENTER, laid.tiles[0]), at(CENTER + 1, CENTER, laid.tiles[1]), at(CENTER + 2, CENTER, l)]
    const result = applyMove(state, { kind: 'steal', victim, placements: down }, dict, mulberry32(1))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.state.board[CENTER][CENTER + 1]).toBeNull() // old spot emptied
    expect(result.state.board[CENTER + 2][CENTER]?.tile.letter).toBe('ל')
  })

  it('refuses a steal that uses no rack letter, skips a lifted tile, or targets your own word', () => {
    const laid = put(emptyBoard(), CENTER, CENTER, 'across', 'דג', 1)
    const state = stateWith(laid.board, 'לאבהוזח')
    const victim = { row: CENTER, col: CENTER, dir: 'across' as const, length: 2 }
    const same = [at(CENTER, CENTER, laid.tiles[0]), at(CENTER, CENTER + 1, laid.tiles[1])]
    expect(checkMove(state, { kind: 'steal', victim, placements: same }, dict).ok).toBe(false)
    const l = state.players[0].rack[0]
    const dropped = [at(CENTER, CENTER, laid.tiles[0]), at(CENTER, CENTER + 1, l)]
    expect(checkMove(state, { kind: 'steal', victim, placements: dropped }, dict).ok).toBe(false)
    const mine = put(emptyBoard(), CENTER, CENTER, 'across', 'דג', 0)
    const ownState = stateWith(mine.board, 'לאבהוזח')
    const withL = [...same, at(CENTER, CENTER + 2, ownState.players[0].rack[0])]
    expect(checkMove(ownState, { kind: 'steal', victim, placements: withL }, dict).ok).toBe(false)
  })

  it('shows nothing for empty tiles and a reason for illegal ones', () => {
    const state = stateWith(emptyBoard(), 'דגלאבהו')
    expect(previewMove(state, [], null, dict).status).toBe('empty')
    const r = state.players[0].rack
    expect(previewMove(state, [at(0, 0, r[0]), at(0, 1, r[1])], null, dict).status).toBe('invalid')
    expect(previewMove(state, [at(CENTER, CENTER, r[0]), at(CENTER, CENTER + 1, r[1])], null, dict).status).toBe('valid')
  })
})
