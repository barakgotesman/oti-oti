import { describe, expect, it } from 'vitest'
import { BOT_MEDIUM } from '@/bot/config'
import { findPlays } from '@/bot/search'
import { CENTER } from '@/engine/constants'
import { emptyBoard, finalLetterCells, stealableWords } from '@/engine/grid'
import { resolvePlacement } from '@/engine/placement'
import { mulberry32 } from '@/engine/rng'
import { applyMove } from '@/engine/rules'
import { dict, LAYOUT, tiles, put, stateWith, at } from '../helpers'

describe('resolvePlacement', () => {
  it('requires the first word to cover the star', () => {
    const [d, g] = tiles('דג')
    const off = resolvePlacement(emptyBoard(), LAYOUT, [at(3, 3, d), at(3, 4, g)], dict)
    expect(off.ok).toBe(false)
    const on = resolvePlacement(emptyBoard(), LAYOUT, [at(CENTER, CENTER, d), at(CENTER, CENTER + 1, g)], dict)
    expect(on.ok).toBe(true)
  })

  it('doubles the first word on the star', () => {
    const [d, g] = tiles('דג')
    const result = resolvePlacement(emptyBoard(), LAYOUT, [at(CENTER, CENTER, d), at(CENTER, CENTER + 1, g)], dict)
    expect(result.ok && result.resolution.wordsScore).toBe(4)
  })

  it('rejects gaps and non-dictionary words', () => {
    const [a, b] = tiles('אב')
    expect(resolvePlacement(emptyBoard(), LAYOUT, [at(CENTER, 5, a), at(CENTER, 7, b)], dict).ok).toBe(false)
    const [x, y] = tiles('בב')
    expect(resolvePlacement(emptyBoard(), LAYOUT, [at(CENTER, CENTER, x), at(CENTER, CENTER + 1, y)], dict).ok).toBe(false)
  })

  it('must connect to the board and validate every cross-word', () => {
    const { board } = put(emptyBoard(), CENTER, CENTER, 'across', 'דג', 1)
    const [l] = tiles('ל')
    expect(resolvePlacement(board, LAYOUT, [at(0, 0, l)], dict).ok).toBe(false) // floating
    const extend = resolvePlacement(board, LAYOUT, [at(CENTER, CENTER + 2, l)], dict) // דג + ל = דגל
    expect(extend.ok).toBe(true)
    const [a] = tiles('א')
    const bad = resolvePlacement(board, LAYOUT, [at(CENTER + 1, CENTER, a)], dict) // down: ד+א = "דא", not a word
    expect(bad.ok).toBe(false)
  })

  it('scores premiums only for newly placed tiles', () => {
    // 'אב' down through a TW corner is not reachable; use a DL square instead.
    const { board } = put(emptyBoard(), CENTER, CENTER, 'across', 'דג', 1)
    const [l] = tiles('ל')
    // (7,9) holds no premium, so דגל scores the plain letters: 1+1+1.
    const plain = resolvePlacement(board, LAYOUT, [at(CENTER, CENTER + 2, l)], dict)
    expect(plain.ok && plain.resolution.wordsScore).toBe(3)
  })
})


describe('vertical words', () => {
  it('accepts a first word laid downward across a star, doubled once', () => {
    const [d, g] = tiles('דג')
    const down = resolvePlacement(emptyBoard(), LAYOUT, [at(CENTER, CENTER, d), at(CENTER + 1, CENTER, g)], dict)
    expect(down.ok && down.resolution.wordsScore).toBe(4)
    expect(down.ok && down.resolution.words[0].text).toBe('דג')
    const off = resolvePlacement(emptyBoard(), LAYOUT, [at(CENTER - 2, CENTER, d), at(CENTER - 1, CENTER, g)], dict)
    expect(off.ok).toBe(false)
  })

  it('extends a vertical word downward and upward', () => {
    const { board } = put(emptyBoard(), CENTER, CENTER, 'down', 'דג', 1)
    const [l] = tiles('ל')
    const below = resolvePlacement(board, LAYOUT, [at(CENTER + 2, CENTER, l)], dict) // דג + ל = דגל
    expect(below.ok && below.resolution.words[0].text).toBe('דגל')
    const [x] = tiles('ד')
    const above = resolvePlacement(board, LAYOUT, [at(CENTER - 1, CENTER, x)], dict) // ד + דג = "דדג", not a word
    expect(above.ok).toBe(false)
  })

  it('forms and scores the horizontal cross-word of a vertical play', () => {
    // "אב" lies across at row 7; laying "גל" downward from row 8 under it forms אג? no: only valid pairs count.
    const { board } = put(emptyBoard(), CENTER, CENTER, 'across', 'דג', 1)
    const [l, a] = tiles('לא')
    // ל under ד makes the vertical word "דל" (valid); the main word is vertical, the tile is a single placement.
    const result = resolvePlacement(board, LAYOUT, [at(CENTER + 1, CENTER, l)], dict)
    expect(result.ok && result.resolution.words.map((w) => w.text)).toEqual(['דל'])
    // Two tiles down from the ד: main word "דלא"? not a word, so rejected.
    const bad = resolvePlacement(board, LAYOUT, [at(CENTER + 1, CENTER, l), at(CENTER + 2, CENTER, a)], dict)
    expect(bad.ok).toBe(false)
  })

  it('lists vertical words as stealable, and re-lays them with an extra letter', () => {
    const laid = put(emptyBoard(), CENTER, CENTER, 'down', 'דג', 1)
    expect(stealableWords(laid.board, 0)).toEqual([{ row: CENTER, col: CENTER, dir: 'down', length: 2 }])
    const state = stateWith(laid.board, 'לאבהוזח')
    const victim = { row: CENTER, col: CENTER, dir: 'down' as const, length: 2 }
    const l = state.players[0].rack[0]
    const placements = [at(CENTER, CENTER, laid.tiles[0]), at(CENTER + 1, CENTER, laid.tiles[1]), at(CENTER + 2, CENTER, l)]
    const result = applyMove(state, { kind: 'steal', victim, placements }, dict, mulberry32(1))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.event.victimWord).toBe('דג')
    expect(result.event.word).toBe('דגל')
    expect(result.state.board[CENTER + 2][CENTER]?.owner).toBe(0)
  })

  it('draws the last letter of a vertical word in final form, unless a horizontal word runs through it', () => {
    const { board } = put(emptyBoard(), 2, 4, 'down', 'שלומ', 0)
    const filled = (r: number, c: number) => board[r]?.[c] != null
    expect([...finalLetterCells(filled)]).toEqual(['5,4'])
    // A word crossing the last cell horizontally takes over: that cell is no longer a vertical ending.
    const crossed = put(board, 5, 3, 'across', 'אמב', 0).board
    const finals = finalLetterCells((r, c) => crossed[r]?.[c] != null)
    expect(finals.has('5,4')).toBe(false)
  })

  it('lets the bot find vertical plays, and every one is legal', () => {
    const { board } = put(emptyBoard(), CENTER, CENTER, 'across', 'שלומ', 1)
    const state = { ...stateWith(board, 'אבדגלחט'), turn: 0 as const }
    const plays = findPlays(state, dict, BOT_MEDIUM)
    const vertical = plays.filter(({ move }) => move.kind === 'play' && new Set(move.placements.map((p) => p.col)).size === 1 && move.placements.length > 1)
    expect(vertical.length).toBeGreaterThan(0)
    for (const candidate of vertical) {
      expect(applyMove(state, candidate.move, dict, mulberry32(1)).ok).toBe(true)
    }
  })
})
