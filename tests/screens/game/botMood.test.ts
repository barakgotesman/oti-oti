import { describe, expect, it } from 'vitest'
import type { GameEvent } from '@/engine/types'
import { reactionTo } from '@/screens/game/botMood'

const event = (over: Partial<GameEvent>): GameEvent => ({
  turnNumber: 1,
  kind: 'play',
  player: 0,
  word: 'דג',
  extraWords: [],
  score: 8,
  potWon: 0,
  placed: [],
  premiumCells: [],
  ...over,
})

describe('the cat reacts to its opponent', () => {
  it('is furious when the opponent takes the pot with a diamond', () => {
    expect(reactionTo(event({ potWon: 12, premiumCells: [{ row: 0, col: 0 }] }), 1)).toBe('angry')
  })

  it('is amazed by a bonus square, scared by a big play, and sad about a steal', () => {
    expect(reactionTo(event({ premiumCells: [{ row: 0, col: 0 }] }), 1)).toBe('amazed')
    expect(reactionTo(event({ score: 40 }), 1)).toBe('scared')
    expect(reactionTo(event({ kind: 'steal', score: 40 }), 1)).toBe('sad')
  })

  it('has no reaction to an ordinary play, and cheers for its own steals', () => {
    expect(reactionTo(event({}), 1)).toBeNull()
    expect(reactionTo(null, 1)).toBeNull()
    expect(reactionTo(event({ player: 1, kind: 'steal' }), 1)).toBe('cheer')
    expect(reactionTo(event({ player: 1 }), 1)).toBeNull()
  })

  it('works for a cat in either seat, so two cats can watch each other', () => {
    // Seat 0's cat reacts to seat 1's move, and cheers for its own.
    expect(reactionTo(event({ player: 1, potWon: 9 }), 0)).toBe('angry')
    expect(reactionTo(event({ player: 0, potWon: 9 }), 0)).toBe('cheer')
    expect(reactionTo(event({ player: 0, potWon: 9 }), 1)).toBe('angry')
  })
})
