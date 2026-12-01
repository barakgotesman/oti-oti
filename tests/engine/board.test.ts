import { describe, expect, it } from 'vitest'
import { BONUS_POOL, CENTER, GRID_SIZE, isCore, isPedestal, isPlayable, premiumAt, randomLayout } from '@/engine/constants'
import { clearCells, emptyBoard, finalLetterCells } from '@/engine/grid'
import { resolvePlacement } from '@/engine/placement'
import { mulberry32 } from '@/engine/rng'
import { createGame } from '@/engine/rules'
import { dict, LAYOUT, tiles, put, at } from '../helpers'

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
