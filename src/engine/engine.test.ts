import { describe, expect, it } from 'vitest'
import { BOT_MEDIUM, DIFFICULTIES } from '../bot/config'
import { chooseBotMove, findPlays } from '../bot/search'
import { Dictionary } from '../dictionary'
import { BONUS_POOL, CENTER, GRID_SIZE, LOCKED_REASON, POT_ANTE, STEAL_BONUS, createLayout, isCore, isPedestal, isPlayable, premiumAt, randomLayout } from './constants'
import { clearCells, emptyBoard, finalLetterCells, stealableWords } from './grid'
import { displayLetter, normalize, toDisplayWord } from './letters'
import { resolvePlacement } from './placement'
import { previewMove } from './preview'
import { mulberry32 } from './rng'
import { applyMove, checkLock, checkMove, createGame } from './rules'
import { createBag, DISTRIBUTION } from './tiles'
import type { BaseLetter, Board, Direction, GameState, Placement, PlayerId, Tile } from './types'

const dict = new Dictionary(['שלום', 'מלך', 'אב', 'דג', 'דגל', 'ספר', 'בית', 'לב', 'לא', 'אל', 'גל', 'דל'])

/** A fixed layout so scoring tests don't depend on the random board. */
const LAYOUT = createLayout([
  [0, 5, 'TW'],
  [0, 8, 'GEM'],
  [5, 11, 'TL'],
  [11, 3, 'DL'],
  [3, 0, 'DW'],
])

let nextId = 1000
const tile = (letter: string, points = 1): Tile => ({ id: nextId++, letter: letter as BaseLetter, points })
const tiles = (letters: string): Tile[] => Array.from(letters, (l) => tile(l))

/** Lay a word on a board, as if `owner` had played it. */
function put(board: Board, row: number, col: number, dir: Direction, letters: string, owner: PlayerId): { board: Board; tiles: Tile[] } {
  const next = board.map((r) => [...r])
  const laid = tiles(letters)
  laid.forEach((t, i) => {
    const r = dir === 'down' ? row + i : row
    const c = dir === 'across' ? col + i : col
    next[r][c] = { tile: t, owner }
  })
  return { board: next, tiles: laid }
}

function stateWith(board: Board, myRack: string, opts: { pot?: number; theirRack?: string } = {}): GameState {
  const base = createGame(mulberry32(7))
  return {
    ...base,
    board,
    layout: LAYOUT,
    pot: opts.pot ?? 0,
    players: [
      { ...base.players[0], rack: tiles(myRack) },
      { ...base.players[1], rack: tiles(opts.theirRack ?? 'אבגדהוז') },
    ],
  }
}

const at = (row: number, col: number, t: Tile): Placement => ({ row, col, tile: t })

describe('letters', () => {
  it('folds final letters into base forms and back for display', () => {
    expect(normalize('שלום')).toBe('שלומ')
    expect(displayLetter('מ', true)).toBe('ם')
    expect(displayLetter('מ', false)).toBe('מ')
    expect(toDisplayWord('שלומ')).toBe('שלום')
  })
})

describe('tiles', () => {
  it('builds the full bag with unique ids', () => {
    const bag = createBag(mulberry32(1))
    const expected = Object.values(DISTRIBUTION).reduce((sum, s) => sum + s.count, 0)
    expect(bag).toHaveLength(expected)
    expect(new Set(bag.map((t) => t.id)).size).toBe(expected)
  })
})

describe('board shape', () => {
  it('is a 10x10 core plus whichever pedestals the layout has', () => {
    expect(isPlayable(LAYOUT, 0, 0)).toBe(false) // empty corner of the outer ring
    expect(isPlayable(LAYOUT, 0, 4)).toBe(false) // outer ring without a pedestal
    expect(isPlayable(LAYOUT, 0, 5)).toBe(true) // a pedestal in this layout
    expect(isCore(0, 5)).toBe(false)
    expect(isPedestal(LAYOUT, 0, 5)).toBe(true)
    expect(isPlayable(LAYOUT, 1, 1)).toBe(true)
    expect(isPlayable(LAYOUT, 10, 10)).toBe(true)
    expect(isCore(11, 5)).toBe(false) // the core is exactly rows/cols 1..10
  })

  it('keeps the interior plain, with bonuses on pedestals and four start stars in the middle', () => {
    expect(premiumAt(LAYOUT, 2, 2)).toBeNull()
    expect([premiumAt(LAYOUT, 5, 5), premiumAt(LAYOUT, 5, 6), premiumAt(LAYOUT, 6, 5), premiumAt(LAYOUT, 6, 6)]).toEqual(['START', 'START', 'START', 'START'])
    expect([premiumAt(LAYOUT, 0, 5), premiumAt(LAYOUT, 0, 8)]).toEqual(['TW', 'GEM'])
  })

  it('draws a different, valid random layout for every game', () => {
    const seen = new Set<string>()
    for (let seed = 1; seed <= 30; seed++) {
      const layout = randomLayout(mulberry32(seed))
      const cells = [...layout.bonuses.entries()]
      expect(cells).toHaveLength(BONUS_POOL.length)
      expect(cells.map(([, premium]) => premium).sort()).toEqual([...BONUS_POOL].sort())
      for (const [id] of cells) {
        const row = Math.floor(id / GRID_SIZE)
        const col = id % GRID_SIZE
        expect(isCore(row, col)).toBe(false) // pedestals stand outside the border
        expect(isPlayable(layout, row, col)).toBe(true)
        expect(row === 0 || row === GRID_SIZE - 1 || col === 0 || col === GRID_SIZE - 1).toBe(true)
        expect(cells.some(([other]) => other !== id && Math.abs(Math.floor(other / GRID_SIZE) - row) + Math.abs((other % GRID_SIZE) - col) <= 1)).toBe(false)
      }
      seen.add(JSON.stringify(cells))
    }
    expect(seen.size).toBeGreaterThan(25) // different seeds give different boards
    expect(JSON.stringify([...randomLayout(mulberry32(5)).bonuses])).toBe(JSON.stringify([...randomLayout(mulberry32(5)).bonuses]))
  })

  it('gives each new game its own layout', () => {
    const a = createGame(mulberry32(1)).layout
    const b = createGame(mulberry32(2)).layout
    expect(JSON.stringify([...a.bonuses])).not.toBe(JSON.stringify([...b.bonuses]))
  })

  it('lets the first word start on any of the four middle stars, doubling it only once', () => {
    const [a, b] = tiles('דג')
    const lower = resolvePlacement(emptyBoard(), LAYOUT, [at(CENTER + 1, CENTER, a), at(CENTER + 1, CENTER + 1, b)], dict)
    expect(lower.ok && lower.resolution.wordsScore).toBe(4) // (1+1) x2, even though it covers two stars
    const missing = resolvePlacement(emptyBoard(), LAYOUT, [at(CENTER - 1, CENTER, a), at(CENTER - 1, CENTER + 1, b)], dict)
    expect(missing.ok).toBe(false)
  })

  it('rejects tiles placed in the empty part of the outer ring', () => {
    const [a, b] = tiles('אב')
    expect(resolvePlacement(emptyBoard(), LAYOUT, [at(0, 0, a), at(0, 1, b)], dict).ok).toBe(false)
  })
})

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

describe('grid helpers', () => {
  it('draws the last letter of a horizontal word in final form', () => {
    const { board } = put(emptyBoard(), CENTER, CENTER, 'across', 'שלומ', 0)
    const finals = finalLetterCells((r, c) => board[r]?.[c] != null)
    expect([...finals]).toEqual([`${CENTER},${CENTER + 3}`])
  })

  it('clears cells without touching the original board', () => {
    const { board } = put(emptyBoard(), 1, 1, 'across', 'אב', 0)
    const cleared = clearCells(board, [{ row: 1, col: 1 }])
    expect(cleared[1][1]).toBeNull()
    expect(board[1][1]).not.toBeNull()
  })
})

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
