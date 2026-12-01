import { describe, expect, it } from 'vitest'
import type { GameEvent } from '@/engine/types'
import { celebratesPlayer, summarizeTurn } from '@/screens/game/afterTurn'

const event = (over: Partial<GameEvent>): GameEvent => ({
  turnNumber: 1,
  kind: 'play',
  player: 0,
  word: 'עם',
  extraWords: [],
  score: 11,
  potWon: 0,
  placed: [{ row: 5, col: 5 }, { row: 5, col: 6 }],
  premiumCells: [],
  ...over,
})

describe('the after-turn popup wording', () => {
  it('speaks to the player in second person and about the cat in third person', () => {
    const mine = summarizeTurn(event({}))
    expect(mine.title).toBe('התור שלך')
    expect(mine.verdict).toBe('קיבלת 11 נקודות.')
    expect(mine.word).toBe('עם')
    expect(mine.points).toBe(11)
    const cat = summarizeTurn(event({ player: 1 }))
    expect(cat.title).toBe('התור של חתולי')
    expect(cat.headline).toBe('חתולי הניח מילה')
    expect(cat.verdict).toBe('חתולי קיבל 11 נקודות.')
  })

  it('lists cross-words, bonus squares, the pot and the full-rack bonus', () => {
    const turn = summarizeTurn(
      event({
        extraWords: ['דג', 'אל'],
        premiumCells: [{ row: 0, col: 0 }, { row: 1, col: 1 }],
        potWon: 12,
        score: 40,
        placed: Array.from({ length: 7 }, (_, i) => ({ row: 5, col: i })),
      }),
    )
    expect(turn.extra).toBe('+ דג, אל')
    expect(turn.notes).toContain('2 משבצות בונוס')
    expect(turn.notes.some((n) => n.includes('הקופה') && n.includes('+12'))).toBe(true)
    expect(turn.notes.some((n) => n.includes('בונוס על כל 7'))).toBe(true)
    expect(turn.mood).toBe('cheer')
  })

  it('shows a steal as old word to new word, with the steal bonus', () => {
    const turn = summarizeTurn(event({ kind: 'steal', victimWord: 'דג', word: 'דגל', score: 26 }))
    expect(turn.word).toBe('דג ← דגל')
    expect(turn.notes.some((n) => n.includes('בונוס גניבה'))).toBe(true)
    expect(turn.mood).toBe('cheer')
  })

  it('earns nothing for locks, exchanges and passes, and says so', () => {
    for (const kind of ['lock', 'exchange', 'pass'] as const) {
      const turn = summarizeTurn(event({ kind, score: 0, lockValue: 3, word: '' }))
      expect(turn.points).toBeNull()
      expect(turn.word).toBeNull()
      expect(turn.verdict).toContain('בלי נקודות')
    }
    expect(summarizeTurn(event({ kind: 'lock', lockValue: 5 })).notes).toEqual(['המשבצת סגורה ל־5 תורות'])
  })
})

describe('the happy jingle', () => {
  it('plays when the player scores with a word, and only then', () => {
    expect(celebratesPlayer(event({ score: 11 }))).toBe(true)
    expect(celebratesPlayer(event({ kind: 'steal', score: 26 }))).toBe(true)
    expect(celebratesPlayer(event({ score: 0 }))).toBe(false)
    expect(celebratesPlayer(event({ player: 1, score: 30 }))).toBe(false)
    for (const kind of ['lock', 'exchange', 'pass'] as const) expect(celebratesPlayer(event({ kind, score: 0 }))).toBe(false)
  })
})
