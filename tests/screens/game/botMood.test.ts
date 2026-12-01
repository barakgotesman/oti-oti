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

describe('the cat reacts to the player', () => {
  it('is furious when the player takes the pot with a diamond', () => {
    expect(reactionTo(event({ potWon: 12, premiumCells: [{ row: 0, col: 0 }] }))).toBe('angry')
  })

  it('is amazed by a bonus square, scared by a big play, and sad about a steal', () => {
    expect(reactionTo(event({ premiumCells: [{ row: 0, col: 0 }] }))).toBe('amazed')
    expect(reactionTo(event({ score: 40 }))).toBe('scared')
    expect(reactionTo(event({ kind: 'steal', score: 40 }))).toBe('sad')
  })

  it('has no reaction to an ordinary play, and cheers for its own steals', () => {
    expect(reactionTo(event({}))).toBeNull()
    expect(reactionTo(null)).toBeNull()
    expect(reactionTo(event({ player: 1, kind: 'steal' }))).toBe('cheer')
    expect(reactionTo(event({ player: 1 }))).toBeNull()
  })
})
